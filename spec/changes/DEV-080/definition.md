---
title: "DEV-080 · Events: definition"
description: The request — one standard for what happens in a product and what it causes, optional in init
owner: Kevin
version: "0.1"
updated: "2026-12-28"
status: draft
origin: review
---

# DEV-080 · Events

**Scope:** the reader, `pedd events`, `pedd add`, `pedd init`, `pedd check`, the template. **Track:** `full`, on `feat/events-standard`.

## What was asked

Kevin, 2026-12-28, of the catalog of notices of OpenPEDD Studio: *"me parece util para tenerlo siempre"*, almost a standard for every
project; *"triggers y conditions y actions dentro de la plataforma"*, on the server, *"por que del front solo generaria el envio de esa señal"*.
And: *"si queda definido como estandar entonces tiene que ir como opcional en el init del framework"*. The proposal was agreed the same day:
*"hacelo como planteaste"*.

## Items

| Item | State | Answer |
|---|---|---|
| Processes | not applicable | The cycle keeps its stages; the piece brings a rule to three of them |
| Glossary | answered | *Event*, *effect*, *optional piece* |
| Rules | not applicable | What holds is in [`ARCH-39`](../../foundations/architecture/events.md) and in each project's Additional Rules |
| PRD | answered | [`init`](../../modules/workspace/init.md), [the business's views](../../modules/views/business.md) |
| System Structure | answered | The reader reads the list and finds what the code tells; `pedd` checks, lists and installs |

## Decisions

[`DEC-82`](../../decisions/DEC-82-events.md), after [`MKT-48`](../../foundations/market/events.md).

## Left for later

The engine's code, once two projects have used the same one. `pedd update`, which is not built: until then an existing project uses
`pedd add events`.
