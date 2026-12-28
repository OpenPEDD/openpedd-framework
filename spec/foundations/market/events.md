---
title: Events and what they cause
description: MKT-48 · How events, automations and notifications are described and sent by tools and patterns, and what each guarantees. Surveyed 2026-12-28
owner: Kevin
version: "1.0"
updated: "2026-12-28"
---

# MKT-48 · Events and what they cause

Surveyed on 2026-12-28 for [`DEC-82`](../../decisions/DEC-82-events.md), from a search over each one's own pages, read by their
summaries and not whole. None was tried.

| Source | What it is | What it does | What it leaves |
|---|---|---|---|
| [Transactional outbox](https://microservices.io/patterns/data/transactional-outbox) | A pattern | The message is saved in the transaction of the change, and sent after | It may be sent more than once: who receives it has to notice |
| [Salesforce](https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/apex_triggers_order_of_execution.htm) | Automations on a record | What changes the record itself runs before saving; mails and other records, after | Its own [guide](https://architect.salesforce.com/decision-guides/trigger-automation) warns of chains that come back on themselves |
| [Inngest](https://www.inngest.com/docs/reference/typescript/v4/functions/triggers) | A service that runs functions by event | Events with a type for their data; a function says which it answers to, and an `if` | The list is in the code: who does not program does not read it |
| [Knock](https://docs.knock.app/send-notifications/triggering-workflows/api) · [Novu](https://docs.novu.co/api-reference/idempotency) | Services of notifications | The code names a workflow by its key; the service sends. A key avoids sending twice, in Novu not for every account | Only notifications: tasks and histories stay apart |
| [EventCatalog](https://www.eventcatalog.dev/docs/plugins/asyncapi/features) | Documentation of events | Each event in Markdown, with who sends it and who receives it, some read from AsyncAPI | It describes messages between services, not what a person receives. No check against the code was found |

## What it shows

| Finding | From |
|---|---|
| What stays inside goes with the change; what goes out, after it | Outbox, Salesforce |
| A send may repeat: it needs a key | Outbox, Knock, Novu |
| An event has a name and a type; what answers it says its condition | Inngest |
| A chain needs a limit | Salesforce |
| The list can be text in the repository | EventCatalog |
| None found joins, in one list read before building, the task, the notification and the mail of each event | All |
