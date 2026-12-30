---
title: "DEV-081 · The data and what comes in: definition"
description: The request — a standard way to give a table its shape and to validate data, kept in every stage
owner: Kevin
version: "0.1"
updated: "2026-12-30"
status: draft
origin: review
---

# DEV-081 · The data and what comes in

**Scope:** the reader, `pedd check`, `pedd init`, `pedd add`, the template, four skills. **Track:** `full`, on `feat/data-model-standard`.

## What was asked

Kevin, 2026-12-30: *"me gustaría que las reglas queden más generales"*; a pattern to look at *"cada vez que se haga el modelado"*; at least one
validator of data and forms when a project starts, *"que sea como la opción recomendada"*; and a way to go over a product that exists. The proposal was agreed the same day:
*"sí, sumarlas dentro de lo que sería el framework"*.

## Items

| Item | State | Answer |
|---|---|---|
| Processes | not applicable | The cycle keeps its stages; each gets its part |
| Rules | not applicable | What holds is in [`ARCH-40`](../../foundations/architecture/data-modeling.md) and [`ARCH-41`](../../foundations/architecture/validation.md) |
| PRD | answered | [`init`](../../modules/workspace/init.md), [the data model](../../modules/views/data-model.md), [`architect`](../../modules/architect/prd.md) |
| System Structure | answered | The reader reads indexes, uniques and limits from Drizzle; `pedd` asks and brings the validator |

## Decisions

[`DEC-83`](../../decisions/DEC-83-data-model-and-validation.md), after [`MKT-49`](../../foundations/market/data-modeling.md), and
[`DEC-84`](../../decisions/DEC-84-sectors-and-what-ifs.md), the other sectors, after [`MKT-50`](../../foundations/market/sectors-and-checks.md).

## Left for later

The code of each kind of datum and the script that makes thousands of rows, once two projects use the same ones. The indexes of Prisma. The sources of
`MKT-49` read only by search. The chapters of OWASP ASVS `MKT-50` did not read.
