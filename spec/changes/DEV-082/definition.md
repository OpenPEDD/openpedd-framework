---
title: "DEV-082 · The questions of the product: definition"
description: The request — that what the research found is always asked, of a new project and of one that exists
owner: Kevin
version: "0.1"
updated: "2026-12-31"
status: draft
origin: review
---

# DEV-082 · The questions of the product

**Scope:** `pedd questions`, `pedd check`, `pedd init`, `pedd update`, the reader, the template, three skills. **Track:** `full`, on `feat/questions-of-the-product`.

## What was asked

Kevin, 2026-12-31: *"qué mejora podés hacer para que las preguntas ya contemplen siempre esto al momento de crear un proyecto nuevo"*, and *"cuando se haga justamente un diagnóstico de
un proyecto, se tengan en cuenta todas esas cosas"*. The proposal was agreed the same day.

And the same day, seeing that the flows of the projects were behind their code: *"los flujos y PRD están desactualizados en los proyectos. no están contemplados los caminos alternativos de volver a
escribir en la documentación y los caminos de excepción"*. It enters here, so the projects are updated once.

## Items

| Item | State | Answer |
|---|---|---|
| Processes | not applicable | The cycle keeps its stages: `specify` asks the client's, `architect` answers the team's |
| Rules | not applicable | What holds is in [`ARCH-46`](../../foundations/architecture/product-questions.md) |
| PRD | answered | [`init`](../../modules/workspace/init.md): the sheet, the command and the check |
| System Structure | answered | The list is the table of `ARCH-46`, which the package carries; the sheet, a document of each project |

## Decisions

[`DEC-87`](../../decisions/DEC-87-written-first.md), what is written first, and
[`DEC-86`](../../decisions/DEC-86-questions-of-the-product.md), after [`MKT-51`](../../foundations/market/product-wide-practices.md).

## Left for later

The pieces several projects share, in the template: the key of a request, the nightly comparison, the sign of a job. What was read only by search in `MKT-51`.
