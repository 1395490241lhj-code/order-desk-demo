# Order Desk

[English](README.md) · **中文**

一个桌面工作台，帮医药分销发货岗位的一名操作员处理订单的发货文件：从客户来信，一直到送达日期。正式版已在它的发货岗位上日常使用；据作者估算，手动编辑文件的时间减少约 80%。

作者 Hongjing Liang · [LinkedIn](https://www.linkedin.com/in/hongjing-liang-5b92552a9/)

| | 手工做 | 用 Order Desk |
|---|---|---|
| Pedigree | 填写一份约 3 分钟 | 不到 30 秒生成 |
| 发货邮件 | 打一封 2–3 分钟 | 草稿立即写好 |
| COA 和 SDS | 到共享盘里找 | 自动找到；找不到时，应用会写明缺什么 |

据作者估算。时间指做出草稿或文件所用的时间，每一份仍由操作员检查。

### [▶ 打开在线演示](https://1395490241lhj-code.github.io/order-desk-demo/?lang=zh) · [English demo](https://1395490241lhj-code.github.io/order-desk-demo/?lang=en) · [关于这个演示](https://1395490241lhj-code.github.io/order-desk-demo/zh/)

不用注册，也不用安装。**全部数据都是虚构的。** 手机上能用；电脑窗口宽 1280 像素以上效果最好。

**联系：** [gorgeous331@outlook.com](mailto:gorgeous331@outlook.com) · [LinkedIn](https://www.linkedin.com/in/hongjing-liang-5b92552a9/) · 作者 Hongjing Liang

![概览页：今天要发的订单、卡着的事、接下来六天](media/hero-zh.png)

![「一单走到底」动画：邮件排序、文件生成并归档、写入单号并读回、送达、订单汇总](media/walkthrough.gif)

<sub>「一单走到底」，录自本仓库的演示（英文界面），加载等待有缩短。</sub>

## 先试这三件事

**时间不多？[一单走到底](https://1395490241lhj-code.github.io/order-desk-demo/?tour=1&lang=zh)**（约 2 分钟）：应用旁边的向导带着一张虚构订单，在真实页面上从客户来信走到送达。

1. **[邮件变成排好序的待办。](https://1395490241lhj-code.github.io/order-desk-demo/?scene=mail&lang=zh)** 每条请求都附上邮件原句和关联的订单。
2. **[稳妥地写入物流单号。](https://1395490241lhj-code.github.io/order-desk-demo/?scene=tracking&lang=zh)** 先看写入前后的值，点「写入 OrderHub（只这一行）」，程序再把这一行读回来比对。
3. **[备齐一单的文件。](https://1395490241lhj-code.github.io/order-desk-demo/?scene=papers&lang=zh)** 三份 PDF 生成并归档，COA 和 SDS 已找到，Pedigree 草稿写成 Word 和 PDF。

然后可以试着让 [AI 对话](https://1395490241lhj-code.github.io/order-desk-demo/?scene=chat&lang=zh)把单号写进所有订单。（这里的回答是预先写好的，没有接真模型。）

底部细条上还有 **模拟 OrderHub：推进状态**。它代表别人在 ERP 里做的一次改动，让你看到队列跟着变。它属于演示，不是应用的功能：应用自己只写两样：单号，连同已发货状态；送达，连同日期，并存一份发票 PDF。

## 怎么做出来的

产品要做什么、遵守哪些规则、怎样才算完成，都由作者 Hongjing Liang 确定；作者指挥整个工作，并审查每次发布。代码和测试由 AI 编程代理（以 Claude Code 为主）按这些规则写成：规划代理拆分一个版本，其他代理分别编写、审查和测试。

怎样管住这些代理：

- **规则就是测试。** 机器能检查的规则写成不变量测试，而不只是文档里的一句话。代理违反规则，测试就会失败，并说明该怎么做。
- **原则上一个版本一次提交**，由另一个代理审查，并为改动的行为附上测试。
- **Windows 上的 CI** 负责类型检查、测试、构建和安装包冒烟测试。通过的那个 ZIP，就是最后签名（Ed25519）并发布的那个。

以下数字在私有源码 0.223.0 版上测得：

| | |
|---|---|
| 发布记录中最近一次 Windows CI（0.222.0） | 5,370 项测试：5,328 项通过，42 项跳过，0 项失败 |
| 写成不变量测试的规则 | 17 个文件，35 个用例 |
| 经自动更新通道发布的签名版本 | 28 个（0.170.0 至 0.222.0） |
| 规模 | 约 102,700 行 TypeScript；590 个测试文件，约 116,700 行 |

## 安全设计

- **每次写入 ERP 都由操作员点击**，而且只限一份很短的白名单：一是物流单号及其发货信息，连同订单改为已发货状态；二是订单改为已送达，连同送达日期。先列出前后对比，只写一行，再读回来。标记送达时还会存一份发票 PDF。
- **读取 ERP** 要经过白名单，只跟着手头的工作走：点击、粘贴、打开订单，或屏幕上那个队列的定时刷新。
- **模型只提建议。** 它没有写入 ERP 的工具。少数写明的情况下，它读到的值会填进空格，并标明需要核对。在对话里它只有只读工具，每个问题的调用次数有上限；草稿卡片在操作员点击之前什么都不执行。
- **宁可留空，也不填错。** 确定不了的值就留空，并标为缺少。
- **邮件、备注和文件都按不可信的输入处理。** 工作邮箱的连接是只读的，回信只是供复制的草稿。
- **不批准发货。** 文件齐了不等于放行。

## 数据会到哪里去

**在这个演示里，哪里也不去。** 页面内的模拟服务回答所有请求，AI 的回答是预先写好的。每个页面都带有 Content-Security-Policy，只允许连接自己的地址；可以查看 [`index.html`](index.html) 里的 `<meta>` 标签，或浏览器的网络面板。

**在正式版里**，工作台的服务运行在操作员的 Windows 电脑上，默认只在本机监听。AI 功能会把要处理的内容发给操作员设置的模型服务，大多由操作员点击后才运行。模型只提建议，没有写入 ERP 的工具。

## 架构

```mermaid
flowchart TB
  UI["浏览器里的工作台<br/>React、TypeScript"] --> API["电脑上的本地服务<br/>Fastify、TypeScript"]
  API --> Read["白名单内的读取"]
  API --> Write["确认后写入，<br/>再读回"]
  API --> Mail["邮箱<br/>只读 IMAP"]
  API --> Files["订单文件夹<br/>PDF、Word"]
  API --> AI["AI 模型<br/>只提建议"]
  Read --> ERP["ERP（OrderHub）"]
  Write --> ERP
```

演示用的是同一个工作台，下面的各部分都由页面内的模拟服务代替。

TypeScript 7 · React 19 · Vite 8 · StyleX · Fastify 5 · Node.js 24 · pdf-lib 和 PDF.js · ImapFlow · Playwright · GitHub Actions

## 这里可以读的代码

应用的源码不公开。演示里有两个脚本是原样放出的，都没有依赖。[`tour.js`](tour.js) 是向导；[`i18n/runtime.js`](i18n/runtime.js) 在页面运行时把中文界面变成英文：`MutationObserver` 在浏览器绘制之前翻译每段文字，React 自己的节点原地不动。它先查整句，再查句型，最后查已知的片段；不认识的文字保持中文。

一个版本要通过这些检查才会公开：

1. 在源码副本里逐词替换名称和字段名，改写内部文字。
2. 泄漏扫描读取要发布的每个文件，包括内嵌的文档、本文和图片的字节。出现一处没有解释的命中，发布就停止。图片画面由人或代理逐张查看。
3. 重合检查：查找与内部文字连续六个词相同的地方。
4. 把已知的名称故意放进副本，证明扫描能找到它们。
5. 373 步的 Playwright 自检用中英文走遍每个页面和整个向导，在 00:10、03:00、12:00、23:50 四个时刻各完整走一遍，全部通过。出现报错、向站外发请求、违反安全策略或漏译，都算失败。

本地运行：`python3 -m http.server`，然后打开显示的地址。

## 关于

一切都是虚构的：Order Desk、OrderHub、Larkfield Pharma、Brookmont Supply，仓库 Northgate、Eastfield、Oakdale，以及所有人名、订单、邮件和号码。药品名和承运商名是普通的公开名称。请不要输入真实的密码或公司资料；需要密码的地方随便填就可以。刷新就恢复原样；向导进行中刷新会留在当前这一步，点「重置演示」从头开始。改动记录见 [CHANGELOG.md](CHANGELOG.md)。

**许可。** © 2026 Hongjing Liang。保留所有权利。本仓库公开，供查看和试用演示；不授予复用演示代码或内容的许可。第三方组件沿用各自的许可，列在 [`/licenses`](licenses/)。见 [LICENSE](LICENSE)。
