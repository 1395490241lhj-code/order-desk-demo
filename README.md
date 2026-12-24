# Order Desk

**English** · [中文](README.zh-CN.md)

A desktop workbench that takes one operator at a pharma distribution shipping desk through the paperwork of an order, from the customer's mail to the delivery date. The full app is in daily use at its shipping desk and has cut the time spent manually editing shipping documents by about 80%, by the author's estimate.

### [▶ Open the live demo](https://1395490241lhj-code.github.io/order-desk-demo/?lang=en) · [中文演示](https://1395490241lhj-code.github.io/order-desk-demo/?lang=zh) · [About the demo](https://1395490241lhj-code.github.io/order-desk-demo/en/)

No sign-up, nothing to install. **All data is fictional.** It works on a phone; a desktop window at least 1280 px wide shows it best.

**Contact:** [gorgeous331@outlook.com](mailto:gorgeous331@outlook.com)

![Overview page: orders to ship today, what is blocked, and the next six days](media/hero.png)

![Walkthrough: ranked mail, the linked order, generated documents, a tracking number written and read back, order history, an AI answer with a chart](media/walkthrough.gif)

<sub>Recorded from the demo in this repository. Loading waits are shortened.</sub>

## Three things to try

1. **[Mail becomes a ranked to-do list.](https://1395490241lhj-code.github.io/order-desk-demo/?scene=mail&lang=en)** Each request carries the sentence it came from and a link to its order.
2. **[A tracking number, written safely.](https://1395490241lhj-code.github.io/order-desk-demo/?scene=tracking&lang=en)** Look at before and after, click **Write to OrderHub (this row only)**, and the app reads the row back and compares.
3. **[A complete set of papers.](https://1395490241lhj-code.github.io/order-desk-demo/?scene=papers&lang=en)** Three PDFs are made and filed, COA and SDS are found, the Pedigree is drafted in Word and PDF.

Then try to talk the [AI chat](https://1395490241lhj-code.github.io/order-desk-demo/?scene=chat&lang=en) into writing to every order. (Its answers are scripted here, no live model.)

## How it was built

The product, its rules and its acceptance criteria were defined by its author, who directed the work and reviewed each release. AI coding agents, mainly Claude Code, wrote the code and the tests under those rules: a planning agent splits up a version; other agents write, review and test it.

How the agents are kept in line:

- **Rules are tests.** What a machine can check is an invariant test, not only a sentence in a document. An agent that breaks one gets a failing run that says what to do.
- **One version, one commit**, as a rule, reviewed by another agent and with tests for the behaviour it changes.
- **CI on Windows** type-checks, tests, builds and smoke-tests the package. The ZIP that passed is the ZIP that gets signed (Ed25519) and published.

Measured on the private source at version 0.223.0:

| | |
|---|---|
| Latest Windows CI run in the release log (0.222.0) | 5,370 tests: 5,328 passed, 42 skipped, 0 failed |
| Rules enforced as invariant tests | 17 files, 35 test cases |
| Signed releases through the auto-update channel | 28 (0.170.0 to 0.222.0) |
| Size | about 102,700 lines of TypeScript, and 116,700 lines in 590 test files |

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

The app's source is not published. One file of this demo is, as written: [`i18n/runtime.js`](i18n/runtime.js) turns the Chinese pages into English while they run. It is a plain script without dependencies. A `MutationObserver` translates each text before the browser paints it, and React's own nodes stay where they are. It looks up whole sentences, then patterns, then known parts; a text it does not know stays Chinese.

What a build has to pass before it is published:

1. Names and field names are replaced word by word in a copy of the source, and internal texts are rewritten.
2. A leak scan reads every published file, including embedded documents, this text and the bytes of the pictures. One unexplained hit stops the release. The pictures themselves are looked at one by one, by a person or an agent.
3. An overlap check looks for six words in a row shared with internal texts.
4. Known names are planted in a copy, to prove that the scan finds them.
5. A 255-step Playwright run drives every page in Chinese and English, at four times of day. It fails on an error, a request that leaves the site, a policy violation or an untranslated text.

To run the demo locally: `python3 -m http.server`, then open the address it shows.

## About

Everything is invented: Order Desk, OrderHub, Larkfield Pharma, Brookmont Supply, the warehouses Northgate, Eastfield and Oakdale, and all people, orders, mails and numbers. Drug and carrier names are ordinary public names. Please do not type real passwords or company data; where a password is asked, any text works. Reload to reset. What changed: [CHANGELOG.md](CHANGELOG.md).

<!-- OWNER: licence choice -->
**Licence.** No licence is granted for the demo code: you may view and use the demo here, and all other rights are reserved. Third-party components keep their own licences, listed in [`licenses/`](licenses/).
