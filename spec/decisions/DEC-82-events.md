---
title: "DEC-82 · What happens is one list, told by one function; a piece only some products need is optional"
description: A standard for notifications, tasks and automatic actions, brought by init when the product needs it
owner: Kevin
version: "1.0"
updated: "2026-12-28"
---

# DEC-82 · What happens is one list, told by one function; a piece only some products need is optional

**Date:** 2026-12-28 · Extends [`DEC-81`](DEC-81-task-steps.md) with rules a piece brings, and [`DEC-42`](DEC-42-pedd-carries-its-template.md) with what `init` may leave out · Decided by Kevin

Almost every product tells people what happened and does things by itself. Each mail and each task was written where someone remembered it,
and nobody could say what a product tells, to whom, or what was missing.

| Decided | Why |
|---|---|
| **One list of events, each with what it causes**, in the module where it happens ([`ARCH-39`](../foundations/architecture/events.md)) | It is read and approved before it is built, like a requirement |
| **One function emits them, on the server; the screen only asks for the action** | Whatever way it is done, the same follows |
| **Event, condition and action, as data; what goes out, through an outbox** ([`MKT-48`](../foundations/market/events.md)) | Known patterns: one more event changes no code but its own |
| **`pedd check` fails on an event the code emits and nobody wrote** | A list nobody checks stops being true |
| **`EVT` is their ID**; the tracking plan names the same events, with `track_metric` | One name for one thing |
| **The names are those of the industry**: trigger, actor, subject, condition, action; and CloudEvents for what is kept. Asked by Kevin, 2026-12-28 | Who comes to it already knows them |
| **It is optional**, the first piece that is: `pedd init` asks, `pedd add` brings it later | A product that tells nobody anything would carry an empty document |
| **It is no item of the definition** ([`ARCH-24`](../foundations/architecture/definition-map.md#when-something-is-an-item)) | An item applies to any project |
| **OpenPEDD Cloud shows the list, and runs none of it** | A client's product cannot depend on ours to send its mails |

| Option | Discarded, and why |
|---|---|
| Installing the engine's code | It would fit one stack. It comes once two projects have used the same one, as a module does ([`DEC-78`](DEC-78-module-templates.md)) |
| A service of notifications | One more provider with the clients' data; the list is needed all the same |
| An editor where people write the rules | Drafts, versions and a simulation, for rules that are few and ours |
| A trigger on each table | It sees a row that changed, not what happened |
| One file for all the events | A module could not be approved, nor built, alone |
| An option per detail of the template | Each is asked of everybody: only what changes what a project writes |
