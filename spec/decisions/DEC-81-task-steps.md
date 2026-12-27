---
title: "DEC-81 · Each task is born with its steps: ours by what it touches, and the project's own"
description: A task lists what it must leave, from the framework's steps and the project's Additional Rules, and closes only with every one settled
owner: Kevin
version: "1.0"
updated: "2026-12-27"
---

# DEC-81 · Each task is born with its steps: ours by what it touches, and the project's own

**Date:** 2026-12-27 · Extends [`DEC-79`](DEC-79-definition-checklist.md) from defining to building · Amends [`DEC-48`](DEC-48-lean-cycle.md): the tasks live on the branch · Decided by Kevin

A task was one box. What always has to be done with it (the story of a new component, the write that fails) was written in several
documents, and nothing said it was missing. What a project decided about how it is built reached a task only if someone remembered.

| Decided | Why |
|---|---|
| **A task says what it touches, and gets the steps of that** ([`ARCH-38`](../foundations/architecture/task-steps.md)) | A list with what does not apply stops being read |
| **A project adds its own in `Additional Rules`**, in its `Architecture Rules`: the stage that keeps them, what they apply to, what they leave, how it is proved | They come from its definition, not from the framework; it decides them once and every task carries them |
| **Every stage reads its own before it starts, and settles them before the next**: `pedd rules <stage>` | What loads later is decided on the mockup: asked for in `build`, the screen is drawn again |
| **A rule is a row; its explanation and its script are files of their own**, only when it needs them | An agent opens what its stage asks, not every rule |
| **`architect` proposes them** when a choice changes how every screen, table or action is made | It is when they are decided |
| **A step is settled with its proof, or the reason it does not apply** | As an item of a definition is |
| **What a command proves, the tool runs and writes**: `pedd task … prove` | An agent does not grade itself where a machine can |
| **A task closes only with every step settled**, and `pedd check` fails on one closed otherwise | A rule nobody checks is forgotten |
| **The tasks live in `changes/<DEV>/tasks.md`**; the issue keeps one line for each | `pedd` reads the branch, not the tracker |

| Option | Discarded, and why |
|---|---|
| The same list for every task | A migration does not need a story |
| The steps in the issue | Only the tracker's own API could check them |
| The project's rules mixed with ours, in the framework's files | An update would erase them |
| `pedd check` fails while a task is open | Work in progress is not an error |
| Every rule in every task | One of `design` or `verify` would arrive late or early, and be answered without looking |
| A script the spec writes out, run as it is | A document would run anything: only a name of `package.json` runs |
| The rules in the agent's instructions, as Kiro and Copilot do ([`MKT-47`](../foundations/market/task-checklists.md)) | They are read, and nobody knows whether they were met |
