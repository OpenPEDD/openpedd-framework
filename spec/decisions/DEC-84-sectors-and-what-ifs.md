---
title: "DEC-84 · A product is checked by its 13 sectors, each with one rule and the same eight what-ifs"
description: From the screen to the database, what is asked of every part, and why the rules are general
owner: Kevin
version: "1.0"
updated: "2026-12-30"
---

# DEC-84 · A product is checked by its 13 sectors, each with one rule and the same eight what-ifs

**Date:** 2026-12-30 · Extends [`DEC-83`](DEC-83-data-model-and-validation.md) to the rest of a product, and [`DEC-81`](DEC-81-task-steps.md) with four steps · Decided by Kevin

Products with a test for each criterion still broke, and always in the same places: a part read as the whole, two at once, a role the database refused, a step with no way back.

| Decided | Why |
|---|---|
| **Thirteen sectors, each with one general rule** ([`ARCH-42`](../foundations/architecture/sectors.md)) | What is not named is not looked at |
| **Eight what-ifs, the same in all of them** | One list is remembered; a list per sector is not |
| **UI, API and MCP are ways in to one action** ([`ARCH-44`](../foundations/architecture/access.md)) | What holds in one holds in all |
| **A mistake seen tries the rules; it does not become one**, unless no rule would have found it | The next mistake is another |
| **A fix looks for its siblings before it closes** | The same one came back from another screen |
| **The session's list orders the agent; `tasks.md` is the one that counts**, also for a small request ([`ARCH-38`](../foundations/architecture/task-steps.md#small)) | What is only in the conversation is lost when it is summed up |

| Option | Discarded, and why |
|---|---|
| A rule per mistake | It grows without end, and only looks back |
| The steps of each task in the tracker | Only its own API could check them ([`DEC-81`](DEC-81-task-steps.md)); it shows progress to people |
| The code of all this in the framework | It would fit one stack: it comes to the template once two projects use the same |
