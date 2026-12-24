<a id="en"></a>

# Order Desk

**English** · [中文](#zh)

A desktop workbench that takes one operator at a pharma distribution shipping desk through the shipping paperwork of an order, from the customer's mail to the delivery date.

### [▶ Open the live demo](https://1395490241lhj-code.github.io/order-desk-demo/?lang=en) · [打开中文演示](https://1395490241lhj-code.github.io/order-desk-demo/?lang=zh)

It runs in your browser: no sign-up, nothing to install. **All data is fictional.** Best in desktop Chrome or Edge, at least 1280 px wide.

**The demo has an English / 中文 switch**, in the strip at the bottom of every page.

![Overview page: orders to ship today, what is blocked, and the next six days](media/hero.png)

## Walkthrough

![Walkthrough: ranked mail, the linked order, generated documents, a tracking number written and read back, order history, an AI answer with a chart](media/walkthrough.gif)

<sub>Recorded from the demo in this repository. Loading waits are shortened.</sub>

## Three things to try

### 1. Mail becomes a ranked to-do list

[Open this scene](https://1395490241lhj-code.github.io/order-desk-demo/?scene=mail&lang=en). AI reads the inbox and lists what each sender wants, most urgent first. Every request carries the sentence it came from and a link to its order. Click an order number to open that order with the request on top.

[![Priority mail: requests with quotes and linked orders](media/scene-mail.png)](https://1395490241lhj-code.github.io/order-desk-demo/?scene=mail&lang=en)

### 2. A tracking number, written safely

[Open this scene](https://1395490241lhj-code.github.io/order-desk-demo/?scene=tracking&lang=en). The number is filled in and the change is laid out as before and after. Click **Write to OrderHub (this row only)**: the app writes one row, reads it back and says whether the result matches what was prepared.

[![Tracking: the values before and after the write, and the confirm button](media/scene-tracking.png)](https://1395490241lhj-code.github.io/order-desk-demo/?scene=tracking&lang=en)

### 3. A complete set of papers

[Open this scene](https://1395490241lhj-code.github.io/order-desk-demo/?scene=papers&lang=en). Invoice, Packing List and Check List are generated and filed in the order's folder. The COA and SDS are found, and the Pedigree is drafted in Word and PDF. Click any file name to look at it.

[![Print check: the files of one order, with the Pedigree draft](media/scene-papers.png)](https://1395490241lhj-code.github.io/order-desk-demo/?scene=papers&lang=en)

Also worth a click: [AI chat](https://1395490241lhj-code.github.io/order-desk-demo/?scene=chat&lang=en) and [order history](https://1395490241lhj-code.github.io/order-desk-demo/?scene=history&lang=en).

## What it does

| Area | |
|---|---|
| Order queues | Reads new, ready, packed and shipped orders from the ERP ("OrderHub") and names the next step of each |
| Documents | Generates the three PDF originals, drafts Pedigree and Receipt Acknowledgement, finds COA and SDS, compares fields across papers |
| Tracking and delivery | Writes tracking numbers and delivery dates to the ERP, with before / after and read-back |
| Mail | Ranks incoming mail, links it to orders, drafts replies to copy |
| Analytics | Shipments by month, drug and customer; which customers may reorder soon |
| Transfers | Prepares the document set for moving stock between warehouses |
| AI chat | Answers questions with read-only tools, tables and charts |
| Updates | One-click updates from signed packages |

## For customers

Shipping a regulated product means copying the same order data between an ERP, a mailbox, Word forms, PDF files and carrier sites. Order Desk puts that work in one place: what must ship today, what is blocked, which papers are missing, and which customer is still waiting for an answer.

It leaves decisions with the person doing the job:

- **Every write to the ERP is the operator's click**, after a before / after view.
- **It sends no mail to customers.** Replies are drafts to review and copy.
- **It does not guess.** A value it cannot establish stays empty and is shown as missing.
- **It does not approve shipments.** Having the papers is not a release, and the app does not present it as one.

The workflow shown here is that of a pharma distribution shipping desk. The same approach fits other teams that work between an ERP, a mailbox and a stack of forms.

<!-- OWNER: contact -->

## How it was built

One person built Order Desk by directing AI coding agents (mainly Claude Code). A planning agent splits up the work, and specialised sub-agents write code, review it and test it. The owner makes the product decisions and approves releases.

Measured on the private source at version 0.223.0:

| | |
|---|---|
| Application code | about 102,700 lines of TypeScript |
| Test code | about 116,700 lines in 590 test files |
| Latest Windows CI run, as recorded in the release log (0.222.0) | 5,370 tests: 5,328 passed, 42 skipped, 0 failed |
| Rules enforced as invariant tests | 17 files, 35 test cases |
| Signed releases through the auto-update channel | 28, counted as the release-log entries with a published tag (0.170.0 to 0.222.0) |

**Method**

- As a rule, each version is one reviewed commit with tests for the behaviour it changes.
- Rules that a machine can check are tests, not only text. If an agent breaks one, the test run fails and says what to do.
- A Windows CI pipeline type-checks, tests, builds and smoke-tests the package. The bytes that passed are the bytes that get signed (Ed25519) and published.

**Safety design**

- The server listens on the local machine only. The connection to the working mailbox is read-only and cannot send.
- ERP reads go through an allowlist and are scoped to the work at hand. They follow the operator's action, such as a click, a paste or opening an order, or the timed refresh of the queue that is open on screen.
- ERP writes are limited to a short allowlist: the tracking number with its shipping details, and the delivery status with its date. Each is shown as before and after, confirmed by the operator and read back. Marking an order delivered also files its invoice PDF.
- A model only proposes. It has no way to write to the ERP. In a few named cases its reading fills an empty field, marked for checking. In chat it has read-only tools and a limited number of calls per question, and its suggestions become draft cards that do nothing until the operator clicks.
- Nothing is guessed: empty beats wrong. A value that cannot be established stays empty.
- Mail, comments and documents are treated as untrusted input.

## Architecture

```mermaid
flowchart LR
  subgraph PC["Operator's Windows PC"]
    UI["Workbench UI<br/>React + TypeScript"]
    API["Local server<br/>Fastify, 127.0.0.1 only"]
    Files[("Order folders<br/>PDF and Word")]
    UI <--> API
    API <--> Files
  end
  API -- "allowlisted reads" --> ERP["ERP<br/>(OrderHub)"]
  API -- "confirmed write, then read-back" --> ERP
  Mail["Mailbox"] -- "read-only IMAP" --> API
  API <-- "text in, proposals out" --> LLM["AI models"]
  CI["Windows CI<br/>test, build, sign"] -- "signed packages" --> API

  subgraph Demo["This repository"]
    DUI["The same UI<br/>redacted build"] <--> Mock["In-page mock server<br/>invented data"]
  end
  UI -. "redaction pipeline" .-> DUI
```

## About this repository

This is the built demo, not the source. The app is tailored to one workplace's process, and its source stays private. The demo is a redacted build of the app's front end with entirely fictional data. A mock server inside the page answers every request.

- **Everything is invented:** Order Desk, OrderHub, Larkfield Pharma, Brookmont Supply, the warehouses Northgate, Eastfield and Oakdale, and all people, orders, mails and numbers. Drug and carrier names are ordinary public names.
- **Nothing leaves the page.** The demo contacts no mailbox, AI service, carrier or ERP. AI answers are scripted, and file pickers return sample files. Reload to reset.
- **Please do not type real passwords or company data.** Where a password is asked, any text works.

How a build is made safe to publish:

1. Names and field names are replaced word by word in a copy of the source. Internal texts are rewritten.
2. A leak scan reads every file that is published: the site with its embedded documents, this README and the bytes of the media files. Any unexplained hit stops the release. A scan cannot read what a picture shows, so the pictures are looked at one by one, and their metadata is removed.
3. An overlap check over the same files looks for runs of six words shared with private prompts, templates and documents.
4. Known private strings are planted in a copy of the site to prove that the scan finds them.
5. A separate agent audits the result independently.
6. A 234-step Playwright check drives every page in Chinese and English. It fails on errors, on requests that leave the site and on untranslated text.

To run it locally: `python3 -m http.server`, then open the address it shows.

## Tech stack

TypeScript 7 · React 19 · Vite 8 · StyleX · Fastify 5 · Node.js 24 · pdf-lib and PDF.js · ImapFlow · Playwright · GitHub Actions · Claude and ChatGPT as model providers

## Licence

<!-- OWNER: licence choice -->
No licence is granted for the demo code: you may view and use the demo here, and all other rights are reserved. Third-party components keep their own licences, listed in [`licenses/`](licenses/).

---

<a id="zh"></a>

# Order Desk（中文）

[English](#en) · **中文**

一个桌面工作台，帮医药分销发货岗位的一名操作员处理订单的发货文件：从客户来信，一直到送达日期。

### [▶ 打开在线演示](https://1395490241lhj-code.github.io/order-desk-demo/?lang=zh) · [Open in English](https://1395490241lhj-code.github.io/order-desk-demo/?lang=en)

在浏览器里直接用，不用注册，也不用安装。**全部数据都是虚构的。** 建议用电脑上的 Chrome 或 Edge，窗口宽 1280 像素以上。

**演示可以在中文和 English 之间切换**，开关在每一页底部的细条里。

![概览页：今天要发的订单、卡着的事、接下来六天](media/hero-zh.png)

## 演示动画

![演示动画：邮件排序、打开关联订单、生成文件、写入单号并读回、订单汇总、AI 用图表回答](media/walkthrough.gif)

<sub>录自本仓库的演示（英文界面），加载等待有缩短。</sub>

## 先试这三件事

### 1. 邮件变成排好序的待办

[打开这个场景](https://1395490241lhj-code.github.io/order-desk-demo/?scene=mail&lang=zh)。AI 读收件箱，列出每个发件人要什么，急的排在前面。每条请求都附上邮件原句和关联的订单。点订单号就能打开那张订单，请求显示在最上面。

[![重要邮件：带原句和关联订单的请求](media/scene-mail-zh.png)](https://1395490241lhj-code.github.io/order-desk-demo/?scene=mail&lang=zh)

### 2. 稳妥地写入物流单号

[打开这个场景](https://1395490241lhj-code.github.io/order-desk-demo/?scene=tracking&lang=zh)。单号已经填好，页面列出写入前和写入后的值。点「写入 OrderHub（只这一行）」，程序只写这一行，再读回来，告诉你结果和准备的是否一样。

[![录单号：写入前后的值和确认按钮](media/scene-tracking-zh.png)](https://1395490241lhj-code.github.io/order-desk-demo/?scene=tracking&lang=zh)

### 3. 备齐一单的文件

[打开这个场景](https://1395490241lhj-code.github.io/order-desk-demo/?scene=papers&lang=zh)。Invoice、Packing List、Check List 自动生成并放进订单文件夹，COA 和 SDS 已经找到，Pedigree 草稿同时写成 Word 和 PDF。点文件名就能查看。

[![打印核对：一张订单的全部文件和 Pedigree 草稿](media/scene-papers-zh.png)](https://1395490241lhj-code.github.io/order-desk-demo/?scene=papers&lang=zh)

还可以看看 [AI 对话](https://1395490241lhj-code.github.io/order-desk-demo/?scene=chat&lang=zh)和[订单汇总](https://1395490241lhj-code.github.io/order-desk-demo/?scene=history&lang=zh)。

## 功能一览

| 部分 | |
|---|---|
| 订单队列 | 从 ERP（「OrderHub」）读取新订单、待核对、已备货和已发货的订单，并写明每单的下一步 |
| 文件 | 生成三份 PDF 原件，起草 Pedigree 和 Receipt Acknowledgement，查找 COA 和 SDS，比对各文件的字段 |
| 单号与送达 | 把物流单号和送达日期写回 ERP，写前对比，写后读回 |
| 邮件 | 给来信排序，关联订单，起草可复制的回信 |
| 分析 | 按月、按药品、按客户看发货；看哪些客户可能快要再订货 |
| 调拨 | 准备仓库之间调货的整套文件 |
| AI 对话 | 用只读工具查数据，用表格和图表回答 |
| 更新 | 一键更新，安装包带签名 |

## 写给客户

发运受监管的产品，意味着把同一份订单数据在 ERP、邮箱、Word 表格、PDF 和承运商网站之间来回抄。Order Desk 把这些工作放到一处：今天要发什么，哪些卡住了，缺哪份文件，哪位客户还在等回复。

决定权始终在操作员手里：

- **每次写入 ERP 都由操作员点击**，点之前先看到前后对比。
- **不给客户发邮件。** 回信只是草稿，看过再复制。
- **不猜。** 确定不了的值就留空，并标为缺少。
- **不批准发货。** 文件齐了不等于放行，程序也不会这样显示。

这里展示的是医药分销发货岗位的流程。其他要在 ERP、邮箱和一堆表格之间工作的团队，也适用同样的做法。

<!-- OWNER: contact -->

## 怎么做出来的

Order Desk 由一个人指挥 AI 编程代理（以 Claude Code 为主）完成。规划代理拆分任务，专门的子代理分别负责写代码、审查和测试。产品决定和发布批准由项目负责人作出。

以下数字在私有源码 0.223.0 版上测得：

| | |
|---|---|
| 应用代码 | 约 102,700 行 TypeScript |
| 测试代码 | 约 116,700 行，590 个测试文件 |
| 发布记录中最近一次 Windows CI（0.222.0） | 5,370 项测试：5,328 项通过，42 项跳过，0 项失败 |
| 写成不变量测试的规则 | 17 个文件，35 个用例 |
| 经自动更新通道发布的签名版本 | 28 个，按发布记录中带发布标签的条目计（0.170.0 至 0.222.0） |

**方法**

- 原则上，每个版本是一次经过审查的提交，并为改动的行为附上测试。
- 机器能检查的规则都写成测试，而不只是文字。代理违反规则时，测试会失败，并说明该怎么做。
- Windows CI 负责类型检查、测试、构建和安装包冒烟测试。通过测试的那份文件，就是最后签名（Ed25519）并发布的那份。

**安全设计**

- 服务只在本机监听。工作邮箱的连接是只读的，不能发信。
- 读取 ERP 要经过白名单，只读手头工作需要的内容。读取由操作员的动作引起（点击、粘贴、打开订单等），或来自屏幕上打开的队列的定时刷新。
- 写入 ERP 只限一份很短的白名单：物流单号及其发货信息，送达状态及日期。每次写入都先列出前后对比，由操作员确认，写完再读回。标记送达时还会存一份发票 PDF。
- 模型只提建议，没有办法写入 ERP。少数写明的情况下，它读到的值会填进空格，并标明需要核对。在对话里它只有只读工具，每个问题的调用次数有上限；它的建议会变成草稿卡片，操作员点击之前什么都不执行。
- 不猜：宁可留空，也不填错。确定不了的值就留空。
- 邮件、备注和文件都按不可信的输入处理。

## 架构

```mermaid
flowchart LR
  subgraph PC["操作员的 Windows 电脑"]
    UI["工作台界面<br/>React + TypeScript"]
    API["本地服务<br/>Fastify，只在 127.0.0.1"]
    Files[("订单文件夹<br/>PDF 和 Word")]
    UI <--> API
    API <--> Files
  end
  API -- "白名单内的读取" --> ERP["ERP<br/>（OrderHub）"]
  API -- "确认后写入，再读回" --> ERP
  Mail["邮箱"] -- "只读 IMAP" --> API
  API <-- "送出文本，返回建议" --> LLM["AI 模型"]
  CI["Windows CI<br/>测试、构建、签名"] -- "带签名的安装包" --> API

  subgraph Demo["本仓库"]
    DUI["同一套界面<br/>脱敏后构建"] <--> Mock["页面内的模拟服务<br/>虚构数据"]
  end
  UI -. "脱敏流程" .-> DUI
```

## 关于本仓库

这里放的是构建好的演示，不是源码。应用是按一个工作环境的流程定制的，源码不公开。演示由应用前端脱敏后构建，数据全部虚构；页面内的模拟服务回答所有请求。

- **一切都是虚构的：** Order Desk、OrderHub、Larkfield Pharma、Brookmont Supply，仓库 Northgate、Eastfield、Oakdale，以及所有人名、订单、邮件和号码。药品名和承运商名是普通的公开名称。
- **数据不会离开页面。** 演示不连接任何邮箱、AI 服务、承运商或 ERP。AI 的回答是预先写好的，选文件时给出的是样例文件。刷新就恢复原样。
- **请不要输入真实的密码或公司资料。** 需要密码的地方随便填就可以。

一个版本怎样才能公开：

1. 在源码副本里逐词替换名称和字段名，改写内部文字。
2. 泄漏扫描读取要发布的每个文件：网站及内嵌的文档、本 README、媒体文件的字节。出现没有解释的命中，发布就停止。扫描看不到图片画面里的内容，所以图片逐张查看，并去掉元数据。
3. 重合检查：在同样这些文件里，查找与私有提示词、模板和文档连续六个词相同的地方。
4. 把已知的私有字符串故意放进网站副本，证明扫描能找到它们。
5. 由另一个代理独立审计结果。
6. 234 步的 Playwright 自检用中英文走遍每个页面。出现报错、向站外发请求或漏译，都算失败。

本地运行：`python3 -m http.server`，然后打开显示的地址。

## 技术栈

TypeScript 7 · React 19 · Vite 8 · StyleX · Fastify 5 · Node.js 24 · pdf-lib 和 PDF.js · ImapFlow · Playwright · GitHub Actions · 模型来自 Claude 和 ChatGPT

## 许可

<!-- OWNER: licence choice -->
演示代码不授予任何许可：你可以在这里查看和使用演示，其他权利保留。第三方组件沿用各自的许可，见 [`licenses/`](licenses/)。
