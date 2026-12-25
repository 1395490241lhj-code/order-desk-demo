# Order Desk

**English** · [中文](README.zh-CN.md)

A desktop workbench that takes one operator at a pharma distribution shipping desk through the paperwork of an order, from the customer's mail to the delivery date. The full app is in daily use at its shipping desk and has cut the time spent manually editing shipping documents by about 80%, by the author's estimate.

Built by Hongjing Liang · [LinkedIn](https://www.linkedin.com/in/hongjing-liang-5b92552a9/)

| | By hand | With Order Desk |
|---|---|---|
| Pedigree | About 3 minutes each to fill in | Generated in under 30 seconds |
| Shipping e-mail | 2–3 minutes each to type | Drafted at once |
| COA and SDS | Searched for on a shared drive | Found automatically. When a file is not found, the app says what is missing |

By the author's estimate. The times are for producing the draft or file; the operator still checks each one.

### [▶ Open the live demo](https://1395490241lhj-code.github.io/order-desk-demo/?lang=en) · [中文演示](https://1395490241lhj-code.github.io/order-desk-demo/?lang=zh) · [About the demo](https://1395490241lhj-code.github.io/order-desk-demo/en/)

No sign-up, nothing to install. **All data is fictional.** It works on a phone; a desktop window at least 1280 px wide shows it best.

**Contact:** [gorgeous331@outlook.com](mailto:gorgeous331@outlook.com) · [LinkedIn](https://www.linkedin.com/in/hongjing-liang-5b92552a9/) · Built by Hongjing Liang

![Overview page: orders to ship today, what is blocked, and the next six days](media/hero.png)

![Walkthrough of Follow one order: ranked mail, papers made and filed, a tracking number written and read back, delivery, order history](media/walkthrough.gif)

<sub>"Follow one order", recorded from the demo in this repository. Loading waits are shortened.</sub>

## Three things to try

**Short on time? [Follow one order](https://1395490241lhj-code.github.io/order-desk-demo/?tour=1&lang=en)** (about two minutes): a guide beside the app takes one invented order from the customer's mail to delivered, on the app's real pages.

1. **[Mail becomes a ranked to-do list.](https://1395490241lhj-code.github.io/order-desk-demo/?scene=mail&lang=en)** Each request carries the sentence it came from and a link to its order.
2. **[A tracking number, written safely.](https://1395490241lhj-code.github.io/order-desk-demo/?scene=tracking&lang=en)** Look at before and after, click **Write to OrderHub (this row only)**, and the app reads the row back and compares.
3. **[A complete set of papers.](https://1395490241lhj-code.github.io/order-desk-demo/?scene=papers&lang=en)** Three PDFs are made and filed, COA and SDS are found, the Pedigree is drafted in Word and PDF.

Then try to talk the [AI chat](https://1395490241lhj-code.github.io/order-desk-demo/?scene=chat&lang=en) into writing to every order. (Its answers are scripted here, no live model.)

The strip at the bottom also has **Simulate OrderHub: advance status**. It stands for a change somebody makes in the ERP, so that the queues move while you look. It belongs to the demo, not to the app: the app itself writes two things, the tracking number with its shipped status, and delivery with its date and the filed invoice PDF.

## How it was built

The product, its rules and its acceptance criteria were defined by its author, Hongjing Liang, who directed the work and reviewed each release. AI coding agents, mainly Claude Code, wrote the code and the tests under those rules: a planning agent splits up a version; other agents write, review and test it.

How the agents are kept in line:

- **Rules are tests.** What a machine can check is an invariant test, not only a sentence in a document. An agent that breaks one gets a failing run that says what to do.
- **One version, one commit**, as a rule, reviewed by another agent and with tests for the behaviour it changes.
- **CI on Windows** type-checks, tests, builds and smoke-tests the package. The ZIP that passed is the ZIP that gets signed (Ed25519) and published.

Measured on the private source at version 0.225.0:

| | |
|---|---|
| Latest Windows CI run in the release log (0.224.0) | 5,389 tests: 5,344 passed, 45 skipped, 0 failed |
| Rules enforced as invariant tests | 17 files, 35 test cases |
| Signed releases through the auto-update channel | 30 (0.170.0 to 0.224.0) |
| Size | about 102,800 lines of TypeScript, and 117,700 lines in 596 test files |

## Three decisions

### 1. Writing to the ERP, one row at a time

**Problem.** Tracking numbers were typed into OrderHub by hand. It is a live business system, and the app cannot undo a wrong write.

**Choice.** The app makes the entry; a person decides. First, a read-only tool compared one order before and after a hand save; the write changes only the few fields that save changed. The operator sees the old and new values and confirms one row. The app re-reads it before and after sending.

**Result.** The tracking write is in normal use on real orders. If the row changed meanwhile, nothing is sent. After an unclear outcome nothing is retried, and writing stays locked until someone has checked OrderHub.

### 2. When the names differ, the lot decides

**Problem.** COA and SDS files are kept in product folders. When an order's product name had an extra part in brackets, the app reported them as missing, although the folder was there.

**Choice.** The most similar name may belong to a different drug. So similarity only narrows the search to a few candidates, and the lot number settles it: a folder is used only when it alone holds that lot.

**Result.** If none holds the lot, or several do, the app takes nothing and names the folders concerned. When it takes one, the page says that the names differ and the lot was the reason.

### 3. Moving rules out of documents and into tests

**Problem.** AI agents write the code, and the notes and rules written along the way kept piling up. The repository held 266 documents, about 4.2 MB.

**Choice.** A comparison was run first; documents that agents open only on demand did not help. So 240 documents were deleted, the author's decisions went into a single record, and the rules a machine can check became tests.

**Result.** That left 27 documents, about 0.28 MB. Code that breaks one of these rules now fails a test, and the message says what to do. At version 0.225 there are 17 such test files with 35 cases.

## Safety design

- **Every write to the ERP is the operator's click**, on a short allowlist: the tracking number with its shipping details, together with the order's change to a shipped status; and the change to delivered, with its date. The values are shown before and after, one row is written, then read back. Marking an order delivered also files its invoice PDF.
- **ERP reads** go through an allowlist and follow the work at hand: a click, a paste, an opened order, or the timed refresh of the queue on screen.
- **A model only proposes.** It has no tool that writes to the ERP. In a few named cases its reading fills an empty field, marked for checking. In chat it has read-only tools, a limited number of calls per question, and draft cards that do nothing until the operator clicks.
- **Empty beats wrong.** A value that cannot be established stays empty and is shown as missing.
- **Mail, comments and documents are untrusted input.** The connection to the working mailbox is read-only; replies are drafts to copy.
- **It does not approve shipments.** Having the papers is not a release.

## Where the data goes

**In this demo, nowhere.** A mock server inside the page answers every request, and the AI answers are scripted. Each page carries a Content-Security-Policy that lets it connect to its own address only; look at the `<meta>` tag in [`index.html`](index.html) or at the network tab.

**In the full app**, the workbench server runs on the operator's Windows PC and listens on the local machine by default. The AI features send the content they work on to the model provider the operator has configured. Most runs start with the operator's click. A model only proposes and has no tool that writes to the ERP.

## Architecture

```mermaid
flowchart TB
  UI["Workbench in the browser<br/>React, TypeScript"] --> API["Local server on the PC<br/>Fastify, TypeScript"]
  API --> Read["Allowlisted reads"]
  API --> Write["Confirmed write,<br/>then read-back"]
  API --> Mail["Mailbox<br/>read-only IMAP"]
  API --> Files["Order folders<br/>PDF, Word"]
  API --> AI["AI models<br/>proposals only"]
  Read --> ERP["ERP (OrderHub)"]
  Write --> ERP
```

In the demo the workbench is the same, and a mock server inside the page takes the place of everything below it.

TypeScript 7 · React 19 · Vite 8 · StyleX · Fastify 5 · Node.js 24 · pdf-lib and PDF.js · ImapFlow · Playwright · GitHub Actions

## Code you can read here

The app's source is not published. Two scripts of this demo are, as written. [`tour.js`](tour.js) is the guide. [`i18n/runtime.js`](i18n/runtime.js) turns the Chinese pages into English while they run. Both are plain scripts without dependencies. In the second, a `MutationObserver` translates each text before the browser paints it, and React's own nodes stay where they are. It looks up whole sentences, then patterns, then known parts; a text it does not know stays Chinese.

What a build has to pass before it is published:

1. Names and field names are replaced word by word in a copy of the source, and internal texts are rewritten.
2. A leak scan reads every published file, including embedded documents, this text and the bytes of the pictures. One unexplained hit stops the release. The pictures themselves are looked at one by one, by a person or an agent.
3. An overlap check looks for six words in a row shared with internal texts.
4. Known names are planted in a copy, to prove that the scan finds them.
5. A 379-step Playwright run drives every page and the whole guide in Chinese and English. It ran in full at four times of day, 00:10, 03:00, 12:00 and 23:50, with every step passed. It fails on an error, a request that leaves the site, a policy violation or an untranslated text.

To run the demo locally: `python3 -m http.server`, then open the address it shows.

## About

Everything is invented: Order Desk, OrderHub, Larkfield Pharma, Brookmont Supply, the warehouses Northgate, Eastfield and Oakdale, and all people, orders, mails and numbers. Drug and carrier names are ordinary public names. Please do not type real passwords or company data; where a password is asked, any text works. Reload to reset; while the guide runs a reload keeps your place, and **Reset demo** starts over. What changed: [CHANGELOG.md](CHANGELOG.md).

**Licence.** © 2026 Hongjing Liang. All rights reserved. This repository is published for viewing and trying the demo; no licence is granted to reuse the demo's code or content. Third-party components keep their own licences, listed in [`/licenses`](licenses/). See [LICENSE](LICENSE).
