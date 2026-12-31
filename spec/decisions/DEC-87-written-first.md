---
title: "DEC-87 · What a product does is written before its code, with its other ways, and a check sees that it was"
description: The flow, its alternatives and its exceptions go first to the PRD; a change of the product no document says does not pass
owner: Kevin
version: "1.0"
updated: "2026-12-31"
---

# DEC-87 · What a product does is written before its code, with its other ways, and a check sees that it was

**Date:** 2026-12-31 · Amends [`DEC-81`](DEC-81-task-steps.md) with two steps · Decided by Kevin

A task was closed with its definition *up to date*, and a third of the ways its flow could go were only in the tests: a person asked, and they were written then. *Done* was believed.

| Decided | Why |
|---|---|
| **First the PRD, then the code**, also for a small request and for what is agreed in a conversation: only the part that changes ([`ARCH-38`](../foundations/architecture/task-steps.md)) | What was agreed stays in the conversation, and the next agent does not read it |
| **Each step of a flow says what leaves it**, an alternative or an exception for each what-if that applies, or *No other path from step 2: why* ([the form](../modules/README.md#use-case)) | A step with no other way is one nobody asked about, or one that has none: they looked alike |
| **Each path has its test, and each case of a test is a path** | The tests knew what the PRD did not |
| **`pedd check`, `written`, fails** when the product changed and no document did, when a task names no document this branch changed, and when a step it writes has no other way and no why ([`FR-WSP-29`](../modules/workspace/init.md)) | An instruction is followed almost always; a check does not forget |
| **What was already so is a warning**, and `/product-audit` compares it with the code once | Everything behind at once would stop every change |

| Option | Discarded, and why |
|---|---|
| Writing the documents from the code, afterwards | They would say what was built, not what was wanted: nobody could tell a mistake |
| A check that reads whether the text is right | It cannot: that is `verify`'s, and a person's |
| Asking for a document on every change | A fix inside changes nothing of what it does: it says so, with why |
