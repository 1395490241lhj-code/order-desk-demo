/* Language layer of the public demo. Loaded first in <head>, before mock.js and the app. Plain script, no build step.
 * Chinese is the app's own language: in Chinese nothing here touches the page. In English every text node and named attribute
 * the app renders is translated in place, in the same task and before paint. */
(function(){
"use strict";
var KEY="order-desk-demo.lang",self=document.currentScript,root=document.documentElement;
var HAN=/[\u3400-\u9fff]/,WIDE=/[\u3001-\u301f\uff01-\uff5e]/;
var ATTRS=["title","aria-label","placeholder","alt","aria-description","aria-valuetext","aria-roledescription","label","data-label","data-hint","data-line","data-rd-tip"];
/** Never read or changed: what a person types, code, and the text of mails and documents. */
var SKIP='script,style,noscript,textarea,[contenteditable="true"],[contenteditable=""],[data-i18n-skip],[data-testid="reader-text"],[data-testid="lk-prep-doc"]';
/** The operator's own words: only a whole dictionary string (a starter question) is translated, never by a pattern. */
var EXACT_ONLY=".ai-chat-operator pre";
/** Inputs the app itself fills with a ready Chinese sentence. */
var FILLED='textarea[data-testid="ai-chat-input"]';

/* ---- which language ---- */
var scene=new URLSearchParams(location.search).get("scene"); // the app takes it out of the address
var store=null;try{store=window.localStorage;}catch(e){} // kept before mock.js puts its own memory store in place
function norm(v){return v&&/^(zh|en)\b/i.test(v)?v.slice(0,2).toLowerCase():null;}
var asked=norm(new URLSearchParams(location.search).get("lang")),kept=null;
try{kept=norm(store&&store.getItem(KEY));}catch(e){}
var lang=asked||kept||(/^zh/i.test(navigator.language||"")?"zh":"en");
if(asked)try{store.setItem(KEY,asked);}catch(e){}
var en=lang==="en",audit=!en&&!!window.__demoI18nAudit; // audit: the page stays Chinese, every lookup is only counted
root.lang=en?"en":"zh-CN";root.setAttribute("data-demo-lang",lang);

/* ---- dictionary ---- */
var exact=new Map(),byKey=new Map(),scoped=[],cache=new Map(),misses=new Map(),hits=new Map(),ready=false;
function squash(s){return s.replace(/\s+/g," ").trim();}
function hanLength(s){return (s.match(/[\u3400-\u9fff]/g)||[]).length;}
function grams(s,visit){for(var i=0;i<s.length;i++)if(HAN.test(s[i])){visit(s[i]);if(i+1<s.length&&HAN.test(s[i+1]))visit(s[i]+s[i+1]);}}
function prepare(){
  var d;if(ready||!(d=window.__demoI18nDict))return;ready=true;
  for(var k in d.exact)exact.set(k,d.exact[k]);
  scoped=d.scoped||[];
  var uses=new Map(),list=(d.patterns||[]).map(function(p){var lits=p[0].split(/\{\d+\}/);return {lits:lits,order:(p[0].match(/\{\d+\}/g)||[]).map(function(x){return +x.slice(1,-1);}),out:p[1],han:hanLength(lits.join(""))};});
  list.forEach(function(p){var seen=new Set();p.lits.forEach(function(l){grams(l,function(g){seen.add(g);});});p.grams=[...seen];seen.forEach(function(g){uses.set(g,(uses.get(g)||0)+1);});});
  // each pattern is filed under its rarest pair of characters, so a text is compared with a handful of them only
  list.forEach(function(p){var best=null;p.grams.forEach(function(g){if(!best||g.length>best.length||(g.length===best.length&&uses.get(g)<uses.get(best)))best=g;});
    if(best){if(!byKey.has(best))byKey.set(best,[]);byKey.get(best).push(p);}});
}
var MONTH=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],DAY={"一":"Mon","二":"Tue","三":"Wed","四":"Thu","五":"Fri","六":"Sat","日":"Sun","天":"Sun"};
/** Dates and weekdays, which no dictionary has to list. */
function calendar(s){
  var m;if((m=/^(?:(\d{4}) ?年 ?)?(\d{1,2}) ?月(?: ?(\d{1,2}) ?[日号])?$/.exec(s))&&+m[2]>=1&&+m[2]<=12)return MONTH[m[2]-1]+(m[3]?" "+m[3]:"")+(m[1]?(m[3]?", ":" ")+m[1]:"");
  if((m=/^(\d{4}) ?年$/.exec(s)))return m[1];
  if((m=/^(\d{1,2})月 (\d+)$/.exec(s))&&+m[1]>=1&&+m[1]<=12)return MONTH[m[1]-1]+": "+m[2];
  if((m=/^(?:周|星期)([一二三四五六日天])$/.exec(s)))return DAY[m[1]];
  return null;
}
var PUNCT={"，":", ","、":", ","；":"; ","：":": ","。":". ","！":"! ","？":"? ","（":" (","）":") ","「":" “","」":"” ","『":" ‘","』":"’ ","【":" [","】":"] ","《":" “","》":"” ","～":"~","％":"%","＋":"+","／":"/","－":"-","＝":"="};
function wide(s){return s.replace(/[\u3001-\u301f\uff01-\uff5e]/g,function(c){return PUNCT[c]||String.fromCharCode(c.charCodeAt(0)>=0xff01?c.charCodeAt(0)-0xfee0:c.charCodeAt(0));});}
function tidy(s){return s.replace(/([)”\w]) +,(?= )/g,"$1,").replace(/[ \t]+/g," ").replace(/ ([,;:.!?)\]”’](?:\s|$))/g,"$1").replace(/([(\[“‘]) /g,"$1").replace(/([.!?…]) ([.;,])/g,"$1").trim();}
/** The pattern's fixed parts in order; the text between them. Leftmost, no regular expression, so never slow. */
function cut(p,s){
  var l=p.lits,first=l[0],last=l[l.length-1];
  if(s.length<first.length+last.length||!s.startsWith(first)||!s.endsWith(last))return null;
  var at=first.length,end=s.length-last.length,got=[];
  for(var i=1;i<l.length-1;i++){
    // a lone blank between two values ("{0} {1} 行"): the later value is one word, the earlier may be several ("Order history 8")
    var j=l[i]===" "&&i===l.length-2?s.slice(at,end).lastIndexOf(" ")+at:s.indexOf(l[i],at);if(j<0||j+l[i].length>end)return null;got.push(s.slice(at,j));at=j+l[i].length;}
  got.push(s.slice(at,end));return got;
}
/** Words that keep their capital inside a sentence: names, papers, countries, days. The rest are labels ("Stock") that become words there ("Reading stock"). */
var CAPITAL=/^(Metformin|Famotidine|Ketoconazole|Oxytocin|Gabapentin|Methotrexate|Oakdale|Eastfield|Northgate|Larkfield|Brookmont|Dana|Sampleton|Invoice|Packing|Check List|Pedigree|Lot|Word|Excel|Claude|Canada|United|Human|Vet|Veterinary|Moving|Receipt|End Use|Mon|Tue|Wed|Thu|Fri|Sat|Sun|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|New Order|Papers Ready|Goods Packed|Order Shipped|Partner Shipped|Order Delivered|Country of Origin|Purchase Ref|Retest Date)\b/;
var PAGES=/^(Overview|Mail|Priority mail|My tasks|New orders|Print check|Tracking|Delivery|Daily shipments|Daily sheet|Order history|Reorder watch|File tools|COA review|Transfer docs|Template prep|OrderHub changes|AI chat|AI assistant|Settings|Document prep|Sample data)$/;
/** `own`: places whose value was a Chinese text of the app. */
function fill(out,vals,own){return out.replace(/\{(\d+)(?:#([^|}]*)\|([^}]*))?\}/g,function(_,n,one,many,at){var v=vals[n];if(v===undefined)v="";if(one!==undefined)return /^\s*1\s*$/.test(v)?one:many;
  if(own&&own[n]&&/^[A-Z][a-z’]+\b/.test(v)&&!CAPITAL.test(v)&&!PAGES.test(v)&&/[A-Za-z0-9},;(] ?$/.test(out.slice(0,at)))v=v[0].toLowerCase()+v.slice(1);
  return v;});}
/** `strict`: a caught value is one phrase, not half of a list (`任务 1 · 邮件 8` is two parts, never "{0} tasks"). */
function byPattern(s,depth,strict){
  if(s.length>1500)return null;
  var cand=new Set();grams(s,function(g){var l=byKey.get(g);if(l)l.forEach(function(p){cand.add(p);});});
  if(!cand.size)return null;
  var loose=null;
  for(var p of [...cand].sort(function(a,b){return b.han-a.han||b.lits.length-a.lits.length;})){
    var got=cut(p,s);if(!got)continue;
    if(strict&&got.some(function(g){return /[，。；]|\s·|·\s|^[·、：]|[·、：]$/.test(g);}))continue;
    var vals=[],own=[],whole=true;
    got.forEach(function(g,i){var v=g;if(HAN.test(g)||WIDE.test(g)){v=look(g,depth+1);if(v===null){whole=false;v=g;}else own[p.order[i]]=HAN.test(g);}vals[p.order[i]]=v;});
    if(whole)return tidy(fill(p.out,vals,own));
    // a sentence around someone's own Chinese words: the sentence is ours, the words stay
    if(!strict&&!loose&&p.han>=4)loose={p:p,vals:vals,own:own};
  }
  return loose&&depth===0?{loose:tidy(fill(loose.p.out,loose.vals,loose.own))}:null;
}
/** Texts the app joins from known parts: cut at punctuation, the longest known stretch wins; one unknown part and the whole stays Chinese. */
function byParts(s,depth){
  var toks=s.split(/([，。；：、！？（）「」『』【】《》“”\n|\/·…—,;:()!?\[\]]|\s+)/).filter(function(x){return x;}),out="";
  if(toks.length<2||toks.length>400)return null;
  for(var i=0;i<toks.length;){
    var done=false;
    // a known stretch may begin with a figure, a Latin word or an opening quote, never with another mark or a blank
    if(/[\w\u3400-\u9fff\ue000「（]/.test(toks[i][0]))for(var j=Math.min(toks.length,i+60);j>i&&!done;j--){
      if(i===0&&j===toks.length||j>i+1&&/^[\s，。；：、·:,;]*$/.test(toks[j-1]))continue;
      var part=toks.slice(i,j).join("");if(!HAN.test(part))break;
      var v=one(part,depth+1);
      if(v!==null){out+=v;i=j;done=true;}
    }
    if(done)continue;
    if(HAN.test(toks[i]))return null;
    out+=wide(toks[i++]);
  }
  return tidy(out);
}
function one(s,depth){
  var v=exact.get(s);if(v!==undefined)return v;
  v=calendar(s);if(v!==null)return v;
  return depth>5?null:byPattern(s,depth,true);
}
/** English of a text, or null. Leading and trailing blanks are kept. */
function look(raw,depth){
  var s=squash(raw);
  if(!HAN.test(s))return WIDE.test(s)?wide(raw).replace(/ {2,}/g," "):raw;
  depth=depth||0;
  // a text of several lines (a report in a <pre>): line by line, each on its own
  if(!depth&&/\S\s*\n\s*\S/.test(raw)&&!exact.has(s)){
    var some=false,lines=raw.split("\n").map(function(l){if(!HAN.test(l))return WIDE.test(l)?wide(l).replace(/ {2,}/g," "):l;var x=look(l);if(x===null)return l;some=true;return x;});
    if(some)return lines.join("\n");
  }
  var v=cache.get(s);
  if(v===undefined){
    v=one(s,depth);
    if(v===null&&depth<=5)v=byParts(s,depth);
    if(v===null&&depth<=5){
      // the outer stop or comma is not part of an entry
      var end=/[，、；。·：:,;\s]+$/.exec(s),core=end?s.slice(0,end.index):s,tail=end?wide(end[0]):"";
      v=byPattern(core,depth,false);
      if(v)v=v.loose?{loose:tidy(v.loose+tail)}:tidy(v+tail);
    }
    if(v&&v.loose)v=v.loose;
    if(depth===0||v!==null){if(cache.size>30000)cache.clear();cache.set(s,v);}
  }
  if(v===null)return null;
  return /^\s*/.exec(raw)[0]+v+(/\S(\s*)$/.exec(raw)||["",""])[1];
}
function where(el){for(var e=el,n=0;e&&n<6;e=e.parentElement,n++)if(e.dataset&&e.dataset.testid)return e.dataset.testid;return el?el.tagName.toLowerCase()+(el.className&&typeof el.className==="string"?"."+el.className.split(" ")[0]:""):"";}
/** Last touch on a whole text: "1 rows" from a list of parts, and the stop after a word that ends in one ("tracking no.."). */
function polish(s){return s.replace(/([)”\w]) +,(?= )/g,"$1,").replace(/(^|[^\d.,:/-])1 (row|order|file|mail|email|shipment|line|day|item|place|container)s\b/g,"$11 $2").replace(/([a-z])\.\.(?=\s|$|["”)])/g,"$1.");}
function translate(raw,el,kind){
  prepare();
  if(!HAN.test(raw))return en&&WIDE.test(raw)?look(raw):raw;
  if(scoped.length){var s=squash(raw);for(var i=0;i<scoped.length;i++)if(scoped[i][1]===s&&el&&el.closest(scoped[i][0]))return scoped[i][2];}
  var v=el&&el.closest(EXACT_ONLY)?exact.get(squash(raw))||null:look(raw),key=squash(raw),book=v===null?misses:hits,m=book.get(key);
  if(v!==null)v=polish(v);
  if(m)m.n++;else book.set(key,{n:1,kind:kind||"text",at:where(el),page:location.hash.slice(1)||"overview"});
  return v;
}
/** For the mock and for dialogs: the English of a whole text, or the text itself. Chinese mode: always the text itself. */
function t(s){if(typeof s!=="string"||!en)return s;var v=translate(s,null,"call");return v===null?s:v;}
function tDeep(x){return typeof x==="string"?t(x):Array.isArray(x)?x.map(tDeep):x&&typeof x==="object"&&Object.getPrototypeOf(x)===Object.prototype?Object.fromEntries(Object.entries(x).map(function(e){return [e[0],tDeep(e[1])];})):x;}

/** For the mock: the Chinese starter question behind the English one this layer put into the chat input; any other text as it is. */
function sourceOf(s){return typeof s==="string"&&filledIn.get(s.trim())||s;}

/* ---- the page ---- */
var texts=new WeakMap(),attrs=new WeakMap(),typed=new WeakMap(),filledIn=new Map();
var INLINE=/^(SPAN|B|STRONG|EM|I|A|SMALL|CODE|MARK|TIME|KBD|U|Q)$/;
function source(n){var r=texts.get(n);return r&&r.out===n.data?r.src:n.data;}
function edge(n,dir){ // the visible character next to a text node, across inline elements
  var a=dir<0?"previousSibling":"nextSibling",b=dir<0?"lastChild":"firstChild",e=n;
  for(var up=0;up<4;up++){
    var s=e[a];while(s&&s.nodeType===8||s&&s.nodeType===3&&!s.data)s=s[a];
    if(s){while(s.nodeType===1&&s[b]&&INLINE.test(s.tagName))s=s[b];return s.nodeType===3?(dir<0?s.data.slice(-1):s.data[0]):"";}
    e=e.parentNode;if(!e||!INLINE.test(e.tagName))return "";
  }
  return "";
}
function put(n,src,out){if(audit)return;if(out!==src)texts.set(n,{src:src,out:out});else texts.delete(n);if(n.data!==out)n.data=out;}
/** Neighbouring text nodes are one sentence for the reader (`今天 {n} 单要发` in JSX is three nodes): they are looked up as one,
 *  the English goes into the first and the others are emptied. React keeps all its nodes and may rewrite any of them. */
function run(list,el){
  var srcs=list.map(source),all=srcs.join("");
  if(!HAN.test(all)&&!WIDE.test(all)){list.forEach(function(n,i){if(texts.has(n))put(n,srcs[i],srcs[i]);});return;}
  if(!audit&&el.tagName==="OPTION"&&!el.hasAttribute("value"))el.setAttribute("value",all); // its text was its value
  prepare();
  if(list.length>1&&(el.closest(EXACT_ONLY)||look(all)===null)){list.forEach(function(n,i){put(n,srcs[i],spaced(translate(srcs[i],el),srcs[i],n,n));});return;}
  var out=spaced(translate(all,el),all,list[0],list[list.length-1]);
  list.forEach(function(n,i){put(n,srcs[i],out===all?srcs[i]:i?"":out);});
}
/** Chinese needs no blank between a figure in bold and the words beside it; English does. */
function spaced(out,src,first,last){
  if(out===null||out===src)return src;
  if(/^[A-Za-z0-9(“]/.test(out)&&/[A-Za-z0-9)%”.,;:]/.test(edge(first,-1)))out=" "+out;
  if(/[A-Za-z0-9),;:%”]$/.test(out)&&/[A-Za-z0-9(“]/.test(edge(last,1)))out+=" ";
  return out;
}
/** `另有 <b>3</b> 项`: a sentence with elements inside. They stand in it as marks; the English is dealt out around them when it
 *  keeps their order and needs no words where the page has no text node. False: the pieces are then looked up one by one. */
function sentence(el){
  var marks=0,all="",slots=[[]];
  for(var n=el.firstChild;n;n=n.nextSibling){
    if(n.nodeType===3){slots[marks].push(n);all+=source(n);}
    else if(n.nodeType===1){if(++marks>6)return false;all+="\ue000";slots.push([]);}
  }
  if(!marks||!HAN.test(all)||el.closest(EXACT_ONLY))return false;
  prepare();
  var v=look(all);if(v===null)return false;v=polish(v);
  var parts=v.split("\ue000");if(parts.length!==marks+1)return false;
  for(var i=0;i<parts.length;i++)if(!slots[i].length&&parts[i].trim())return false;
  translate(all,el); // counted once
  slots.forEach(function(list,i){
    var srcs=list.map(source),src=srcs.join(""),out=parts[i];
    if(list.length&&!HAN.test(src)&&!WIDE.test(src)&&!out.trim())out=src;
    list.forEach(function(n,k){put(n,srcs[k],k?"":out);});});
  return true;
}
/** The buttons this app puts into the text of a template (「撤销」) are the app's own words. */
function skipped(el){var s=el.closest(SKIP);return !!s&&!(s.matches('[data-testid="lk-prep-doc"]')&&el.closest("button"));}
function textsOf(el){
  if(skipped(el))return;
  if(el.firstElementChild&&sentence(el))return;
  var list=[];
  for(var n=el.firstChild;n;n=n.nextSibling){if(n.nodeType===3)list.push(n);else if(n.nodeType===1&&list.length){run(list,el);list=[];}}
  if(list.length)run(list,el);
}
function attr(el,name){
  var v=el.getAttribute(name),r=attrs.get(el),old=r&&r[name];
  if(v===null||old&&old.out===v)return;
  if(!HAN.test(v)&&!WIDE.test(v)){if(old){delete r[name];el.removeAttribute("data-zh-"+name);}return;}
  if(el.closest("[data-i18n-skip]")||skipped(el)&&!(name==="placeholder"||name==="aria-label"||name==="title"))return;
  var out=translate(v,el,name);
  if(audit)return;
  el.setAttribute("data-zh-"+name,v); // the app's own selectors and styles still find it by its Chinese name
  if(out!==null){if(!r)attrs.set(el,r={});r[name]={src:v,out:out};el.setAttribute(name,out);}
}
function filled(el){
  if(audit||!el.matches(FILLED)||!HAN.test(el.value)||typed.get(el)===el.value)return;
  var v=look(el.value);if(v===null||v===el.value)return;
  filledIn.set(v.trim(),el.value.trim());
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,"value").set.call(el,v);el.dispatchEvent(new Event("input",{bubbles:true}));
}
function element(el){
  for(var i=0;i<ATTRS.length;i++)if(el.hasAttribute(ATTRS[i]))attr(el,ATTRS[i]);
  if(el.tagName==="INPUT"&&/^(button|submit|reset)$/.test(el.type))attr(el,"value");
}
function subtree(top,parents){
  if(top.nodeType===3){if(top.parentElement)parents.add(top.parentElement);return;}
  if(top.nodeType!==1)return;
  element(top);
  var w=document.createTreeWalker(top,5);
  for(var n=w.nextNode();n;n=w.nextNode()){if(n.nodeType===1)element(n);else if(HAN.test(n.data)||WIDE.test(n.data)||texts.has(n))parents.add(n.parentElement);}
}
var spent={calls:0,ms:0,max:0};
function onChange(list){
  var from=performance.now(),parents=new Set(),areas=new Set();
  // a node the app wrote to has a new source text, whatever stood in it
  list.forEach(function(m){if(m.type==="characterData")texts.delete(m.target);});
  list.forEach(function(m){
    if(m.type==="attributes"){if(m.attributeName!=="value")attr(m.target,m.attributeName);else element(m.target);}
    else if(m.type==="characterData"){if(m.target.parentElement)parents.add(m.target.parentElement);}
    else{m.addedNodes.forEach(function(n){if(n.isConnected)subtree(n,parents);});if(m.target.nodeType===1){parents.add(m.target);if(m.target.tagName==="TEXTAREA")areas.add(m.target);}}
  });
  parents.forEach(function(p){if(p.isConnected){textsOf(p);if(p.tagName==="TEXTAREA")areas.add(p);}});
  watcher.takeRecords(); // our own writes
  areas.forEach(filled); // last: the app answers the input event at once, and those changes must be seen
  var ms=performance.now()-from;spent.calls++;spent.ms+=ms;if(ms>spent.max)spent.max=ms;
}
var watcher=new MutationObserver(onChange);

/* ---- the switch, in the demo's own strip ---- */
function addSwitch(){
  var strip=document.getElementById("demo-strip");if(!strip||strip.querySelector("[data-demo-lang-switch]"))return;
  var landed=location.hash; // where ?scene=… led; the switch goes to the same scene again while its page is still open
  var box=document.createElement("span");box.setAttribute("data-demo-lang-switch","");box.setAttribute("data-i18n-skip","");
  box.setAttribute("role","group");box.setAttribute("aria-label",en?"Language":"语言");
  [["zh","中文"],["en","English"]].forEach(function(l,i){
    if(i)box.append(" / ");
    var a=document.createElement("a");a.textContent=l[1];a.lang=l[0];a.hreflang=l[0];
    var url=function(){var u=new URL(location.href);u.searchParams.set("lang",l[0]);if(scene&&location.hash===landed)u.searchParams.set("scene",scene);return u.href;};
    a.href=url();if(l[0]===lang)a.setAttribute("aria-current","true");
    a.addEventListener("click",function(e){a.href=url();if(l[0]===lang)e.preventDefault();else try{store.setItem(KEY,l[0]);}catch(x){}});
    box.append(a);
  });
  strip.append(box);
}
/** The strip: what this is, the page about it, the language; × leaves a small tag with the last two. */
function fillStrip(){
  var strip=document.getElementById("demo-strip");if(!strip||strip.firstChild)return;
  var add=function(tag,text,to){var e=document.createElement(tag);e.textContent=text;(to||strip).append(e);return e;},say=add("span",en?"Demo":"演示");
  add("span",en?" · all data is fictional":" · 数据均为虚构",say).className="ds-all";
  add("span",en?" · AI answers are scripted":" · AI 回答是预先写好的",say).className="ds-ai";
  var c=strip.getAttribute("data-contact-"+lang);
  if(c){c=JSON.parse(c);var k=add(c.href?"a":"span",c.text);if(c.href)k.href=c.href;k.className="ds-contact";}
  var li=strip.getAttribute("data-linkedin");
  if(li){var n=add("a","LinkedIn");n.href=li;n.target="_blank";n.rel="noopener";n.className="ds-contact ds-linkedin";}
  var about=add("a",en?"About":"关于");about.href="./"+lang+"/";about.className="ds-about";
  addSwitch();
  var x=add("button","×");x.type="button";x.className="ds-x";x.setAttribute("aria-label",en?"Make this strip small":"收起提示");x.addEventListener("click",function(){strip.classList.add("is-small");});
  strip.hidden=false;
}
var css=document.createElement("style");
css.textContent="[data-demo-lang-switch] a[aria-current]{font-weight:600;text-decoration:underline;text-underline-offset:3px;cursor:default}";
document.head.append(css);
document.addEventListener("DOMContentLoaded",fillStrip);

/* ---- English mode ---- */
// parser-blocking on purpose: the words are there before the app draws its first line
var base=self.src.replace(/[^/]*$/,"");
var head=document.querySelector("title");if(head&&/index|^$/.test(location.pathname.split("/").pop()))head.textContent=en?"Order Desk · Shipping workbench":"Order Desk · 发货工作台";
if(en||audit)document.write((en?'<link rel="stylesheet" href="'+base+'en.css">':"")+'<script src="'+base+'en.js"><\/script>');
if(en){
  // the app looks some buttons up by their Chinese label
  var bySource=function(sel){return typeof sel==="string"&&HAN.test(sel)?sel.replace(/\[([\w-]+)([~|^$*]?=)((["'])(?:(?!\4)[^])*\4)/g,function(all,name,op,val){return HAN.test(val)?"[data-zh-"+name+op+val:all;}):sel;};
  [[Document.prototype,["querySelector","querySelectorAll"]],[DocumentFragment.prototype,["querySelector","querySelectorAll"]],[Element.prototype,["querySelector","querySelectorAll","matches","closest"]]].forEach(function(x){
    x[1].forEach(function(name){var real=x[0][name];x[0][name]=function(sel){return real.call(this,bySource(sel));};});});
  // browser dialogs and notices
  ["confirm","alert","prompt"].forEach(function(name){var real=window[name];if(real)window[name]=function(text,more){return real.call(window,t(text),more);};});
  if(window.Notification)window.Notification=new Proxy(window.Notification,{construct:function(N,a){return new N(t(a[0]),Object.assign({},a[1],a[1]&&a[1].body?{body:t(a[1].body)}:{}));}});
  // dates the app writes for Chinese readers
  ["toLocaleString","toLocaleDateString","toLocaleTimeString"].forEach(function(name){var real=Date.prototype[name];
    Date.prototype[name]=function(loc,opt){return typeof loc==="string"&&/^zh/i.test(loc)?real.call(this,"en-US",name==="toLocaleDateString"?opt:Object.assign({hourCycle:"h23"},opt)):real.call(this,loc,opt);};});
}
if(en||audit){
  document.addEventListener("input",function(e){if(e.isTrusted&&e.target&&e.target.tagName==="TEXTAREA")typed.set(e.target,e.target.value);},true);
  var all={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS.concat("value")};
  watcher.observe(document,all);
  // the demo's folder window stands in a shadow root, which a watcher of the document does not see
  var shadow=Element.prototype.attachShadow;
  Element.prototype.attachShadow=function(init){var root=shadow.call(this,init);watcher.observe(root,all);return root;};
}
// what stood in <head> before this script: the title
document.addEventListener("DOMContentLoaded",function(){if(en||audit){var t=document.querySelector("title");if(t)textsOf(t);}});
window.__demoI18n={lang:lang,t:t,tDeep:tDeep,sourceOf:sourceOf,misses:misses,hits:hits,spent:spent};
})();
