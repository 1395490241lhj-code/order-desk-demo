/* The demo's own guide, outside the app: "Follow one order", the ERP side (what people do in the order system itself) and "Reset demo".
 * A plain script beside the app. It looks at the page and at the invented ERP (mock.js: __demoErp) and points; the visitor clicks.
 * Its words are Chinese here; the English stands in the dictionary of the language layer, from tour/en.json. */
(function(){
"use strict";
var NO="LKS10097601",erp=window.__demoErp,i18n=window.__demoI18n,en=!!i18n&&i18n.lang==="en",store=erp.tour;
var PAPERS="Papers Ready",PACKED="Goods Packed",SHIPPED="Order Shipped",DELIVERED="Order Delivered";
function tt(zh,more){var s=en?i18n.t(zh):zh;if(en&&s===zh)console.error("demo guide: no English for "+zh);for(var k in more)s=s.replace("{"+k+"}",more[k]);return s;}

/* ---- looking at the page ---- */
function shown(e){return !!e&&e.checkVisibility({visibilityProperty:true})&&e.getClientRects().length>0;}
function all(sel){return [].slice.call(document.querySelectorAll(sel)).filter(shown);}
function id(x,inside){return all((inside||"")+' [data-testid="'+x+'"]')[0]||null;}
function page(){return location.hash.slice(1)||"overview";}
function rank(){return erp.rank(erp.order(NO).status);}
function reached(s){return rank()>=erp.rank(s);}
function row(no){return all('main tr,main [role="row"]').filter(function(r){return r.textContent.indexOf(no||NO)>=0;})[0]||null;}
function inRow(x){var r=row();return r&&[].slice.call(r.querySelectorAll('[data-testid="'+x+'"]')).filter(shown)[0]||null;}
function nav(v){return id("nav-"+v);}
function listed(){return all('main .lk-source-item').filter(function(e){return e.dataset.shipmentNo===NO||e.textContent.indexOf(NO)>=0;})[0]||null;}
function isOpen(){var e=listed();return !!e&&e.classList.contains("selected")||!!id("lk-order-copy-no")&&all("main .lk-lot-header").some(function(h){return h.textContent.indexOf(NO)>=0;});}
function made(kind){var e=id("lk-market-doc-"+kind);return !!e&&/\.pdf/.test(e.textContent);}
/** Only once it has stood still for a second and a half: the app may still prepare the Pedigree, a line comes and goes with that and the button moves under the pointer. */
var quiet=0;
function makeButton(){var b=all("main button").filter(function(b){return /^(生成三份 PDF 原件|Make the 3 PDF originals)$/.test(b.textContent.trim());})[0]||null;if(!b||all('main label small[role="status"]').length){quiet=0;return null;}if(!quiet)quiet=Date.now();return Date.now()-quiet>1500?b:null;}
function advanceButton(){return document.querySelector("#demo-panel .dp-advance");}
function type(input,value){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(input,value);input.dispatchEvent(new Event("input",{bubbles:true}));}

/* ---- the way of the one order ----
 * need: the status the step starts from (Skip brings the order there); over: from this status on the step has nothing left to do;
 * on: its page; enter: opening that page is part of the step, the ring goes from its menu entry to the target; open: with the order open; at: what to click; done: seen on the page or in the ERP, never a timer; do: other than a click;
 * ready: what must be on the page for this step; a reload may have closed it, then the step before is shown again, with its line and its target;
 * look: what to bring into view, calm: only where it is not in view already; read: the app reads its queues when the step comes. */
var STEPS=[
 {say:"最急的来信要明天发货。点开它的订单。",on:"triage",over:PAPERS,at:function(){return all('main [data-testid="mt-order-open"]').filter(function(e){return e.textContent.indexOf(NO)>=0;})[0];},done:function(){return page()==="orders"&&isOpen();}},
 {say:"选库存在 ERP 里做。在下面推进状态。",on:"orders",open:true,erp:true,over:PAPERS,at:advanceButton,done:function(){return false;}},
 {say:"到「打印核对」，生成三份 PDF 原件。",on:"print",enter:true,open:true,need:PAPERS,over:PACKED,at:makeButton,done:function(){return page()==="print"&&(!!id("lk-original-place")||made("invoice")&&made("check_list"));}},
 {say:"放进订单文件夹，Pedigree 草稿会跟着写好。",ready:function(){return !!id("lk-original-place")||made("invoice")||!makeButton();},on:"print",open:true,need:PAPERS,over:PACKED,at:function(){return id("lk-original-place");},done:function(){return made("invoice")&&made("pedigree");}},
 {say:"看过文件核对，再到 ERP 里标为已打包。",on:"print",open:true,erp:true,need:PAPERS,over:PACKED,papers:true,at:advanceButton,look:function(){return id("lk-market-doc-list");},done:function(){return false;}},
 {say:"货已打包。到「录单号」点「录入单号」。",on:"tracking",enter:true,need:PACKED,over:SHIPPED,papers:true,at:function(){return inRow("lk-ship-write");},done:function(){return page()==="tracking"&&(!!id("lk-tracking-write-code")||!!id("lk-tracking-write-send"));}},
 {say:"填入承运商的单号 {number}",ready:function(){return !!id("lk-tracking-write-code")||!!id("lk-tracking-write-send");},on:"tracking",need:PACKED,over:SHIPPED,papers:true,more:function(){return {number:erp.number(NO)};},at:function(){return id("lk-tracking-write-code");},
  done:function(){return typed()||!!id("lk-tracking-write-send");},do:function(e){type(e,erp.number(NO));}},
 {say:"准备写入，这时还没有写进 ERP。",ready:function(){return typed()||!!id("lk-tracking-write-send");},on:"tracking",need:PACKED,over:SHIPPED,papers:true,at:function(){return id("lk-tracking-write-prepare");},done:function(){return !!id("lk-tracking-write-send");}},
 {say:"看过写入前后，再写这一行。",ready:function(){return !!id("lk-tracking-write-send")||reached(SHIPPED);},on:"tracking",need:PACKED,papers:true,at:function(){return id("lk-tracking-write-send");},done:function(){return reached(SHIPPED)&&!id("lk-tracking-write-send");}},
 {say:"读回和准备的一样。打开「发货汇总」。",need:SHIPPED,over:DELIVERED,papers:true,look:readBack,calm:true,at:function(){return nav("record");},done:function(){return page()==="record";}},
 {say:"它在今天的发货表里。到「查送达」查看物流。",on:"delivery",enter:true,need:SHIPPED,over:DELIVERED,papers:true,before:unlisted,
  also:function(){return unlisted()?"今天的发货表里没有它，点「重新读取」。":null;},at:function(){return inRow("lk-ship-track-link");},done:function(){return tracked;}},
 {say:"承运商说已送达，点「标送达」。",on:"delivery",need:SHIPPED,over:DELIVERED,papers:true,at:function(){return inRow("lk-ship-deliver");},done:function(){return !!id("lk-delivered-prepare")||!!id("lk-delivered-send");}},
 {say:"同样先准备，看前后对比。",ready:function(){return !!id("lk-delivered-prepare")||!!id("lk-delivered-send");},on:"delivery",need:SHIPPED,over:DELIVERED,papers:true,at:function(){return id("lk-delivered-prepare");},done:function(){return !!id("lk-delivered-send");}},
 {say:"写入送达，程序会再读回来。",ready:function(){return !!id("lk-delivered-send")||reached(DELIVERED);},on:"delivery",need:SHIPPED,papers:true,at:function(){return id("lk-delivered-send");},done:function(){return reached(DELIVERED)&&!id("lk-delivered-send");}},
 {say:"已送达。到「发货汇总」，切到「订单汇总」。",on:"record",enter:true,read:true,need:DELIVERED,papers:true,look:readBack,calm:true,at:function(){return historyTab();},done:function(){return !!historyRow();}},
 {say:"走完了：从来信到送达，都记在这里。",ready:function(){return page()!=="record"||!!historyRow();},need:DELIVERED,papers:true,end:true,at:function(){return page()==="record"?historyCell():null;},done:function(){return false;}}
];
/** The number stands in the entry row, long enough to be prepared. */
function typed(){var f=id("lk-tracking-write-code");return !!f&&f.value.trim().length>=12;}
/** What the app says after a write: the row as it was read back. */
function readBack(){var e=id("tw-read-back");return e&&e.closest(".tw");}
/** The daily sheet was read before this order left: its button to read again. The cells of the sheet are fields. */
function unlisted(){var fields=all("main table input,main table td");return page()==="record"&&fields.length&&!fields.some(function(f){return /LKB10097601/.test(f.value||f.textContent);})&&id("lk-record-fill")||null;}
function historyTab(){return all("main button,main a").filter(function(b){return /^(订单汇总|Order history)$/.test(b.textContent.trim());})[0]||null;}
function historyRow(){return page()!=="record"?null:all("main .oh-row,main tr,main li,main [role=row]").filter(function(r){return r.textContent.indexOf(NO)>=0&&r.textContent.indexOf(DELIVERED)>=0;}).pop()||null;}
/** On a phone the row is wider than the page: there its status stands for it. */
function historyCell(){var r=historyRow();if(!r||!narrow())return r;return [].slice.call(r.querySelectorAll("td,[role=cell],span,div")).filter(function(c){return c.textContent.indexOf(DELIVERED)>=0;})[0]||r;}
var PAGE={triage:"邮件",orders:"新订单",print:"打印核对",tracking:"录单号",delivery:"查送达",record:"发货汇总"},GO={triage:"email"};

/* ---- state ---- */
var at=store.step,tracked=false,held=false,erpOpen=false,chosen=null,byTour=false,drawn="",panel,tourBox,erpBox,ring,shownSince=0,scrolled=false,moved=false,busy=false,where="";
/** Where the step stands: a page or an order that must be open first, else the step's own line and target. */
function situation(){
  var s=STEPS[at],line=s.say,target=null,past=held&&over(s);
  if(past)return {line:line,target:null,past:true};
  if(s.on&&page()!==s.on&&!s.end){
    if(s.enter)return {line:s.also&&s.also()||line,target:s.before&&s.before()||nav(s.on),look:s.look?s.look():null,step:true};
    if(s.on==="triage"&&id("tab-triage"))target=id("tab-triage");else target=nav(GO[s.on]||s.on);
    return {line:"先回到「{page}」。",more:{page:tt(PAGE[s.on])},target:target,detour:true};}
  if(s.open&&!isOpen()&&listed())return {line:"先打开这张订单。",target:listed(),detour:true};
  // a reload empties the page's fields: back to the step whose place is there, without losing count
  for(var n=at;n>0&&STEPS[n].ready&&!STEPS[n].ready();)n--;
  var e=STEPS[n],spot=e.at();
  return {line:e.also&&e.also()||e.say,more:e.more?e.more():null,target:usable(spot)?spot:null,look:e.look?e.look():null,step:true,of:e,back:n<at};
}
/** Never a button that cannot be pressed: the app is at work, or something is missing. */
function usable(e){return !!e&&!e.disabled;}
function over(s){return !!s.over&&reached(s.over)||s.done();}
function go(n,hold){at=Math.max(0,Math.min(STEPS.length-1,n));held=!!hold;scrolled=false;moved=false;shownSince=0;tracked=tracked&&at>10;store.save(STEPS[at].papers?{step:at,papers:true}:{step:at});
  var e=!!STEPS[at].erp;if(e){if(!erpOpen){erpOpen=true;byTour=true;}chosen=NO;}else if(byTour){erpOpen=false;byTour=false;}
  if(STEPS[at].end||STEPS[at].read)void readAgain([NO]);draw(true);}
/** The app's own reads, as after its next look at the ERP: of the queues that changed here, and of the page on the screen by its own timer. */
function readAgain(words){return Promise.resolve(window.__demoRead?window.__demoRead(words):null).then(function(){window.__demoErpAt=Date.now();},function(e){console.error("demo guide: read",e);});}
function advance(){if(busy)return;var no=chosen,o=erp.order(no);if(!o||!o.next)return;busy=true;erp.advance(no);readAgain([o.status,o.next]).then(function(){busy=false;draw(true);});draw(true);}
function skip(){var next=STEPS[at+1],changed=!!next.need&&!reached(next.need);if(changed){erp.bring(NO,next.need);void readAgain(erp.statuses.slice(0,5));}go(at+1);}
function start(){var u=new URL(location.href);u.search="";u.searchParams.set("tour","1");u.searchParams.set("lang",en?"en":"zh");u.hash="";location.assign(u.href);}
function exit(){store.end();at=null;if(byTour){erpOpen=false;byTour=false;}draw(true);}
function reset(){store.end();var u=new URL(location.href);u.search="";u.searchParams.set("lang",en?"en":"zh");u.hash="overview";if(u.href===location.href)location.reload();else{history.replaceState(null,"",u.href);location.reload();}}

/* ---- the panel ---- */
function el(tag,text,cls,to){var e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;if(to)to.append(e);return e;}
function button(text,cls,to,run){var b=el("button",text,cls,to);b.type="button";b.addEventListener("click",run);return b;}
function build(){
  panel=el("div");panel.id="demo-panel";panel.hidden=true;panel.setAttribute("data-i18n-skip","");panel.setAttribute("role","region");panel.setAttribute("aria-label",tt("演示向导"));
  tourBox=el("div",null,"dp-tour",panel);erpBox=el("div",null,"dp-erp",panel);
  ring=el("div");ring.id="demo-ring";ring.hidden=true;ring.setAttribute("aria-hidden","true");document.body.append(ring,panel);
  var strip=document.getElementById("demo-strip"),before=strip.querySelector(".ds-about")||strip.lastChild;
  [["ds-tour","一单走到底","走一单",start],["ds-erp","模拟 OrderHub：推进状态","ERP 侧",function(){erpOpen=!erpOpen;byTour=false;if(erpOpen)chosen=at!==null?NO:erp.open||chosen||NO;draw(true);}]].forEach(function(x){
    var b=button(null,"ds-do "+x[0],null,x[3]);b.setAttribute("aria-label",tt(x[1]));el("span",tt(x[1]),"l",b);el("span",tt(x[2]),"s",b);strip.insertBefore(b,before);});
  // the chat page of a phone has no room for the last two: they stand in a small menu there
  var more=button("⋯","ds-more",null,function(){show(menu.hidden);}),menu=el("div");menu.id="demo-more";menu.hidden=true;menu.setAttribute("data-i18n-skip","");
  function show(on){menu.hidden=!on;more.setAttribute("aria-expanded",String(on));if(on)menu.firstChild.focus({preventScroll:true});}
  more.setAttribute("aria-label",tt("更多"));more.setAttribute("aria-controls","demo-more");show(false);strip.insertBefore(more,strip.querySelector("[data-demo-lang-switch]"));
  button(tt("模拟 OrderHub：推进状态"),"dm-erp",menu,function(){show(false);strip.querySelector(".ds-erp").click();});
  var about=strip.querySelector(".ds-about");if(about){var link=el("a",tt("关于这个演示"),"dm-about",menu);link.href=about.href;}
  document.addEventListener("click",function(e){if(!menu.contains(e.target)&&e.target!==more)show(false);},true);
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!menu.hidden){show(false);more.focus();}});addEventListener("hashchange",function(){show(false);});document.body.append(menu);
}
function drawTour(now){
  tourBox.replaceChildren();if(at===null){tourBox.hidden=true;return;}tourBox.hidden=false;
  var s=STEPS[at],h=el("div",null,"dp-head",tourBox);el("h2",tt("一单走到底")+" · "+tt("第 {n} 步，共 {all} 步",{n:at+1,all:STEPS.length}),null,h);button(tt("退出向导"),"dp-x dp-exit",h,exit);
  var p=el("p",tt(now.line,now.more),"dp-line",tourBox);p.setAttribute("aria-live","polite");
  var r=el("div",null,"dp-row",tourBox);
  if(at>0)button(tt("上一步"),"dp-back",r,function(){go(at-1,true);});
  if(s.end){button(tt("再走一遍"),"dp-again dp-main",r,start);button(tt("重置演示"),"dp-reset",r,reset);if(!now.back)return;}
  else button(tt(now.past?"继续":"跳过"),"dp-skip"+(now.past?" dp-main":""),r,function(){now.past?go(at+1):skip();});
  if(now.target)button(tt("替我做"),"dp-do",r,function(){var n=situation();if(!n.target||!shown(n.target))return;if(n.of&&n.of.do)n.of.do(n.target);else n.target.click();});
  if(now.away)button(tt("在哪里"),"dp-show",r,function(){var n=situation();if(n.target){moved=true;center(n.target);}});
}
function drawErp(){
  erpBox.replaceChildren();erpBox.hidden=!erpOpen;if(!erpOpen)return;
  var o=erp.order(chosen)||erp.order(NO);chosen=o.no;
  var h=el("div",null,"dp-head",erpBox);el("h2",tt("OrderHub 一侧（模拟）"),null,h);button(tt("关闭"),"dp-x dp-close",h,function(){erpOpen=false;byTour=false;draw(true);});
  el("p",tt("模拟在 ERP 里做的改动。程序自己只写两样：单号，连同已发货状态；送达，连同日期，并存一份发票 PDF。"),"dp-note",erpBox);
  var pick=el("select",null,null,erpBox);pick.setAttribute("aria-label",tt("选一张订单"));
  erp.list().forEach(function(x){var i=el("option",x.no+" · "+x.product,null,pick);i.value=x.no;i.selected=x.no===o.no;});pick.addEventListener("change",function(){chosen=pick.value;draw(true);});
  var trail=el("div",null,"dp-trail",erpBox);
  // a distributor's own status is shown only where it applies
  erp.statuses.filter(function(s){return s!=="Partner Shipped"||o.partner;}).forEach(function(s,i){if(i)el("span","→",null,trail);var e=el(s===o.status?"b":"span",s,null,trail);if(s===o.status)e.setAttribute("aria-current","step");});
  var r=el("div",null,"dp-row",erpBox);
  if(o.next){var b=button(tt("推进到 {status}",{status:o.next}),"dp-advance dp-main",r,advance);b.disabled=busy;}
  else el("p",o.app?tt("下一个状态 {status} 由程序写入，在「{page}」页。",{status:o.app.to,page:tt(PAGE[o.app.page])}):tt("已到最后一个状态。"),"dp-note dp-next",r);
  button(tt("重置演示"),"dp-reset",r,reset);
}
/** Drawn anew only when something in it changed, so that a focus or an open list stays. */
function draw(force){
  var now=at===null?null:situation(),o=erpOpen?erp.order(chosen):null;
  if(now&&now.target&&!panel.contains(now.target))now.away=!inView(now.target);
  var key=JSON.stringify([at,held,now&&[now.line,now.more,!!now.target,!!now.away,!!now.past],erpOpen,chosen,o&&o.status,busy]);
  if(force&&key!==drawn||key!==drawn){
    var had=panel.contains(document.activeElement)?document.activeElement.className:"",wasTour=JSON.parse(drawn||"[]").slice(0,3).join();drawn=key;
    drawTour(now);if(o||!erpOpen)drawErp();
    panel.hidden=at===null&&!erpOpen;if(had&&!panel.hidden){var f=[].slice.call(panel.querySelectorAll("button,select")).filter(function(b){return b.className===had;})[0];if(f)f.focus({preventScroll:true});}
    document.body.classList.toggle("demo-guided",!panel.hidden);document.body.style.setProperty("--demo-panel",panel.hidden?"0px":panel.offsetHeight+"px");
  }
  return now;
}
var narrow=function(){return innerWidth<=760;};
function floor(){return innerHeight-22-(narrow()&&!panel.hidden?panel.offsetHeight:0);}
/** What of the element can be seen: the window's part, less the panel on a phone and the boxes it scrolls in. */
function inView(e){
  var r=e.getBoundingClientRect(),top=0,end=floor();
  for(var a=e.parentElement;a&&a!==document.body;a=a.parentElement)if(/auto|scroll|hidden/.test(getComputedStyle(a).overflowY)){var b=a.getBoundingClientRect();top=Math.max(top,b.top);end=Math.min(end,b.bottom);}
  if(r.height>end-top)return r.top<end-40&&r.bottom>top+40;
  return r.top>=top-1&&r.bottom<=end+1&&r.left>=0&&r.right<=innerWidth+1;
}
function center(e){e.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});var r=e.getBoundingClientRect(),want=Math.max(70,(floor()-Math.min(r.height,floor()))/2);if(!inView(e))scrollBy({top:r.top-want,behavior:"instant"});}
/** The panel stands where it leaves the target free. */
function place(target){
  if(narrow()){panel.removeAttribute("data-at");return;}
  if(!target||panel.contains(target)){if(!panel.dataset.at)panel.dataset.at="br";return;}
  var t=target.getBoundingClientRect(),w=panel.offsetWidth,h=panel.offsetHeight,spots={br:[innerWidth-16-w,innerHeight-34-h],bl:[208,innerHeight-34-h],tr:[innerWidth-16-w,12],tl:[208,12]};
  var clear=function(b){return function(k){var x=spots[k][0],y=spots[k][1];return x+w<b.left-16||x>b.right+16||y+h<b.top-16||y>b.bottom+16;};},free=clear(t);
  // the order's whole row stays readable too, where a corner allows it
  var line=row(),wide=line&&line.contains(target)?clear(line.getBoundingClientRect()):free,both=function(k){return free(k)&&wide(k);},keys=Object.keys(spots);
  if(!panel.dataset.at||!both(panel.dataset.at))panel.dataset.at=keys.filter(both)[0]||(free(panel.dataset.at||"br")?panel.dataset.at||"br":keys.filter(free)[0]||"br");
}
/** Looks again and again at what is there; a step is over when the page or the ERP shows it. */
function look(){
  if(at!==null){
    var s=STEPS[at],finished=over(s);
    if(held&&!finished)held=false;
    // the target of the next step often comes with the answer: only then is this step left
    if(!held&&finished&&!s.end){go(at+1);return;}
  }
  // another page: its target is brought into view like a new step's
  if(where!==page()){where=page();scrolled=false;moved=false;shownSince=0;}
  var now=draw(),t=now&&now.target,calm=at!==null&&STEPS[at].calm;
  if(now&&(t||now.look)&&!moved){
    if(!shownSince)shownSince=Date.now();
    var see=now.look||t;
    if(calm&&now.look&&inView(see))scrolled=true;
    // brought into view once when it comes, and for two seconds more while the app still builds the page around it
    if(!panel.contains(see)&&(!scrolled||Date.now()-shownSince<2000)&&(now.look?calm?!inView(see):!scrolled:!inView(see))){if(now.look&&!calm){see.scrollIntoView({block:"start",behavior:"instant"});scrollBy({top:-150,behavior:"instant"});}else center(see);scrolled=true;}
  }
  place(t);
  var on=t&&panel.contains(t),visible=t&&(on||inView(t));ring.hidden=!visible;
  if(visible){var r=t.getBoundingClientRect(),q=5;ring.classList.toggle("on-panel",!!on);ring.style.cssText="left:"+(Math.max(2,r.left-q))+"px;top:"+(r.top-q)+"px;width:"+(Math.min(innerWidth-2,r.right+q)-Math.max(2,r.left-q))+"px;height:"+(r.height+2*q)+"px";}
}
function begin(){
  if(!document.getElementById("demo-strip"))return;build();
  document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest('[data-testid="lk-ship-track-link"]');if(a&&row()&&row().contains(a))tracked=true;},true);
  ["wheel","touchmove"].forEach(function(n){addEventListener(n,function(){moved=true;},{passive:true,capture:true});});
  if(at!==null)at=Math.min(at,STEPS.length-1);
  // the app fills its first page before it draws: the guide comes with it
  var root=document.getElementById("root"),wait=function(){if(!root.firstChild||!document.querySelector("main")){setTimeout(wait,60);return;}if(at!==null)go(at);(function loop(){try{look();}catch(e){console.error("demo guide",e);}setTimeout(loop,120);})();};wait();
  window.__demoTour={steps:STEPS.length,state:function(){var n=at===null?null:situation(),t=n&&n.target,r=t&&t.getBoundingClientRect();return {at:at,line:n&&tt(n.line,n.more),detour:!!(n&&n.detour),target:r&&{x:r.x,y:r.y,w:r.width,h:r.height,tag:t.tagName,id:t.dataset.testid||t.className},status:erp.order(NO).status};}};
}
document.addEventListener("DOMContentLoaded",begin);
})();
