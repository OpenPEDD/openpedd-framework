---
title: Events
description: ARCH-39 · What happens in a product and what each thing causes, written once and emitted by one function; the fields, the engine and what checks it. Optional
owner: Kevin
version: "2.0"
updated: "2026-12-28"
---

# ARCH-39 · Events

**Someone does something, and other things follow**: a line in a history, a task, a notification, a mail. Here they are one list, and
one function that emits them ([`DEC-82`](../../decisions/DEC-82-events.md)). A product that tells nobody anything goes without it.

| Word | Means |
|---|---|
| **Event** | Something that happened, already done: `proposal.sent`. Never an order, nor a click |
| **Rule** | One thing it causes: **if** its condition holds, **then** its action |
| **Emit** | To say that it happened, once, from the function that did it |

Its form is event, condition and action, known in the industry; what is kept of each event takes its names from
[CloudEvents](https://github.com/cloudevents/spec/blob/main/cloudevents/spec.md).

## The list [#the-list]

Each module writes its own in `modules/<module>/events.md`, or `events-<part>.md` when it does not fit in one. Two tables:

```markdown
| ID | Event | Trigger | Actor | Subject |
|---|---|---|---|---|
| `EVT-07` | `proposal.sent` | A seller sends the proposal | seller | opportunity |

| Event | Condition | Action | Template | Recipient | Timing | Completed by | Cancelled by |
|---|---|---|---|---|---|---|---|
| `EVT-07` | | log_activity | {actor} sent proposal {number} | | | | |
| `EVT-07` | | create_task | Ask if they reviewed the proposal | seller | 2 business days | `message.sent` | `proposal.accepted` · `proposal.rejected` |
```

### The event [#event-fields]

| Field | Required | Holds |
|---|---|---|
| `ID` | Yes | `EVT-nn`, never given to another |
| `Event` | Yes | `thing.done`: its name in the code |
| `Trigger` | Yes | What happens, in a sentence |
| `Actor` | Yes | The role, `system`, or the service that makes it happen |
| `Subject` | Yes | The entity it is of, whose history and tasks it reaches. The most precise first |

### Its rules [#rule-fields]

| Field | Required | Holds |
|---|---|---|
| `Condition` | No: empty is always | A name in the code, that is true or false: `client.at_risk` |
| `Action` | Yes | One of [these](#actions) |
| `Template` | Yes | What the person reads, its data in braces: `{number}`. For `run_action`, the action's name |
| `Recipient` | To send, or to give a task | A role; for `call_integration`, the system |
| `Timing` | The same, but for a system | One of [these](#timing) |
| `Completed by` | On a task | The events that **complete** it, or `manual`. Someone did it |
| `Cancelled by` | No | For a task, or an email of another day: the events after which it is **no longer needed**. Nobody did it |

Names are in English, in `snake_case`. A template is written in English; its other languages are in the project's messages, with the same braces.

### Actions [#actions]

| Action | Does |
|---|---|
| `log_activity` | A line in the history of its subject |
| `create_task` | Something a person has to do |
| `send_notification` | A notification in the product |
| `send_email` | An email |
| `call_integration` | A message to another system |
| `run_action` | An action of the product |
| `track_metric` | A measure for the metrics |

**The list is closed**: one more is a change here, for every product.

### Timing [#timing]

| Written | When |
|---|---|
| `immediate` · `daily_digest` | At once · in the morning email. Not for a task: it is due on a day |
| `same_day` · `7 days` · `2 business days` | Counted from the event. `2, 5 days` is once in each |
| `month day 5` · `month_end` | A day of its month |
| `on {meeting_time}` · `1 business day before {meeting_time}` | A date only the event knows |

### What always holds [#rules]

| Rule | Why |
|---|---|
| What has to be done is a task; what is only to be known, a notification | One asks, the other tells |
| The same event never reaches a person as both | Two for one thing teach not to read |
| A task is completed by an event, whoever does it and from wherever | Nobody marks what is already done |
| Completed and cancelled are told apart | *Done* has to say what was done |
| An event with no rule is not written | The list says what follows, not every click |

## What is kept of each event [#record]

| Field | Holds | From |
|---|---|---|
| `id` | Its own | CloudEvents |
| `type` | `proposal.sent` | CloudEvents |
| `source` | The part of the product, or the service, that emitted it: `studio/sales` | CloudEvents |
| `subject` | `opportunity:123`. What else it is of goes in `related` | CloudEvents |
| `time` | When it happened | CloudEvents |
| `data` | What its templates ask for | CloudEvents |
| `actor` | Who made it happen | Ours |
| `causation_id` | The event that caused it, if one did | Common practice |
| `idempotency_key` | What makes it the same event: `stripe:evt_1` | Common practice |
| `link` | The page it opens | Ours |

## How it runs [#the-engine]

```mermaid
sequenceDiagram
  participant S as Screen or service
  participant A as Action
  participant E as Engine
  participant O as Outbox
  S->>A: send the proposal
  A->>A: checks who may, and does it
  A->>E: emitEvent("proposal.sent", subject, data)
  E->>E: its rules, whose condition holds
  E->>E: history, tasks, notifications
  E->>O: a row for each email or message
  Note over A,O: One transaction: all of it, or nothing
  O-->>O: sent after, and tried again if it fails
```

| Piece | Is |
|---|---|
| **The screen** | Asks for the action. It never says what follows |
| **`emitEvent(event, …)`** | The one way to say it. The function that does the thing calls it, on the server, in its transaction |
| **The rules** | Typed data made from the list: a name that is not in it does not compile, nor an event with a brace of its template unsaid |
| **What stays inside** | History, tasks and notifications: in the same transaction |
| **What goes out** | Emails and messages: a row in an outbox, sent after, tried again. A send may repeat, so each carries its key |
| **What a date causes** | A daily job looks for it and emits it: `price.expired` |
| **What a service says** | Its webhook, once checked, emits it: `charge.paid` |

**Always true:**

- **Once**: each result has a key, event, rule and recipient. Emitted twice, it is written once.
- **Kept**: each event is a row that is never edited.
- **Nowhere else**: the tables take a row only from the engine; the database refuses any other.
- **With an end**: an event caused by another says which. The chain stops at the third.
- **Seen when it stops**: what could not be sent, or waits past its day, is told to who can fix it.

Where the events live, the outbox's sender and the job are choices of the project, in an `ADR`.

## What checks it [#checks]

| Check | Fails on |
|---|---|
| `pedd check`, `events` | An event written twice, or with a field missing; an action or a timing that is none of these; a task nothing completes, or that waits for an event nobody wrote; **an event the code emits and the list does not have** |
| `pedd events --missing` | It lists the events written that no code emits yet. It never fails: the spec comes first |
| A test of the project, over **every event of the list** | What it writes is not what its rules say; emitted twice, it is written twice; what completes or cancels it does not |
| A test of the database | A row written past the engine |
| [Additional Rules](task-steps.md#additional-rules) | A stage that ends without its part: `specify` writes the event, `build` emits it once, `verify` sees none missing |

The code is read by the name of the function, `events.emitter` in `workspace.yaml`, `emitEvent` by default. An event whose name is put
together at run time is not seen: write it whole.

## To add one [#one-more]

Its row, with its rules; then `emitEvent(…)` where it is done. No screen and no other rule changes.

## In a project [#in-a-project]

`pedd init` asks if it is wanted; `pedd add events` brings it later. Either leaves `foundations/architecture/events.md`, the three
Additional Rules and the line in `workspace.yaml`. The engine is not installed: each project writes its own, in its language.
