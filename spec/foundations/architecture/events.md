---
title: Events
description: ARCH-39 · What happens in a product and what each thing causes, written once and told by one function; the form, the engine and what checks it. Optional
owner: Kevin
version: "1.1"
updated: "2026-12-28"
---

# ARCH-39 · Events

**Someone does something, and other things follow**: a line in a history, a task, a notification, a mail. Here they are one list, and
one function that tells them ([`DEC-82`](../../decisions/DEC-82-events.md)). A product that tells nobody anything goes without it.

| Word | Means |
|---|---|
| **Event** | Something that happened, already done: `proposal.sent`. Never an order, nor a click |
| **Effect** | One thing it causes, with its condition, to whom and when |
| **Tell** | To say that it happened, once, from the function that did it |

## The list [#the-list]

Each module writes its own in `modules/<module>/events.md`, or `events-<part>.md` when it does not fit in one. Two tables:

```markdown
| ID | Event | When | Of | By |
|---|---|---|---|---|
| `EVT-07` | `proposal.sent` | The proposal is sent | Sale | Seller |

| Event | If | Does | What | To | When | Until | Dropped with |
|---|---|---|---|---|---|---|---|
| `EVT-07` | | record | {person} sent the proposal {n} | | | | |
| `EVT-07` | | task | Ask if they read it | Seller | In 2 working days | `message.sent` | `proposal.accepted` · `proposal.rejected` |
```

| Column | Holds |
|---|---|
| `Event` | `thing.done`: its name in the code. Taken by one, it is never given to another |
| `Of` | What it is of: the entity whose history and whose tasks it reaches |
| `By` | The role, the system, or the service that makes it happen |
| `If` | A condition on what it is of. Empty: always |
| `Does` | One of [these](#what-it-does) |
| `What` | What the person reads, with its data in braces |
| `When` | `At once`, `Daily`, or a term. For a task, when it is due |
| `Until` | Only for a task: the events that **complete** it, or *by hand*. Someone did it |
| `Dropped with` | For a task, or a mail of another day: the events after which it is **no longer needed**. Nobody did it |

### What an event does [#what-it-does]

`record`: a line in the history of what it is of · `task`: something a person has to do · `notify`: a notification in the product ·
`mail`: a mail · `send`: a message to another system · `run`: an action of the product · `track`: a measure for the
metrics. **The list is closed**: one more is a change here, for every product.

| Rule | Why |
|---|---|
| What has to be done is a `task`; what is only to be known, a `notify` | One asks, the other tells |
| The same event never reaches a person as both | Two for one thing teach not to read |
| A task is completed by an event, whoever does it and from wherever | Nobody marks what is already done |
| Done and no longer needed are told apart | *Done* has to say what was done |
| An event that causes nothing is not written | The list says what follows, not every click |

## How it runs [#the-engine]

```mermaid
sequenceDiagram
  participant S as Screen or service
  participant A as Action
  participant E as Engine
  participant O as Outbox
  S->>A: send the proposal
  A->>A: checks who may, and does it
  A->>E: happened("proposal.sent", sale, data)
  E->>E: its effects, whose condition holds
  E->>E: history, tasks, notifications
  E->>O: a row for each mail or message
  Note over A,O: One transaction: all of it, or nothing
  O-->>O: sent after, and tried again if it fails
```

| Piece | Is |
|---|---|
| **The screen** | Asks for the action. It never says what follows |
| **`happened(event, of, data)`** | The one way to tell. The function that does the thing calls it, on the server, in its transaction |
| **The rules** | The effects as typed data, `{ when, if, then }`, with a type for the names: one that is not in the list does not compile |
| **What stays inside** | History, tasks and notifications: in the same transaction |
| **What goes out** | Mails and messages: a row in an outbox, sent after, tried again. A send may repeat, so each carries its key |
| **What a date causes** | A daily job looks for it and tells it: `price.expired` |
| **What a service says** | Its webhook, once checked, tells it: `charge.paid` |

**Always true:**

- **Once**: each effect has a key, event, rule and target. Told twice, it is written once.
- **Kept**: each event is a row that is never edited, with who, when and what it caused.
- **With an end**: an effect that causes another event says which one it came from. The chain stops at the third.

Where the events live, the outbox's sender and the job are choices of the project, in an `ADR`.

## What checks it [#checks]

| Check | Fails on |
|---|---|
| `pedd check`, `events` | An event written twice, or with a cell missing; a task that nothing closes, or that waits for an event nobody wrote; **an event the code tells and the list does not have** |
| `pedd events --missing` | It lists the events written that no code tells yet. It never fails: the spec comes first |
| A test of the project, for each event | What it causes is not what is written; told twice, it is written twice |
| [Additional Rules](task-steps.md#additional-rules) | A stage that ends without its part: `specify` writes the event, `build` tells it once, `verify` sees none missing |

The code is read by the name of the function, `events.told_by` in `workspace.yaml`, `happened` by default. An event whose name is put
together at run time is not seen: write it whole.

## To add one [#one-more]

Its row, with what it causes; then `happened(…)` where it is done. No screen and no other rule changes.

## In a project [#in-a-project]

`pedd init` asks if it is wanted; `pedd add events` brings it later. Either leaves `foundations/architecture/events.md`, the three
Additional Rules and the line in `workspace.yaml`. The engine is not installed: each project writes its own, in its language.
