---
title: "DEC-83 · No table without its eight questions, and one validator for what comes in"
description: How a table is given its shape and what is typed is checked, in every stage; what a product that exists does to catch up
owner: Kevin
version: "1.0"
updated: "2026-12-30"
---

# DEC-83 · No table without its eight questions, and one validator for what comes in

**Date:** 2026-12-30 · Extends [`DEC-68`](DEC-68-domain-and-architecture-items.md) with the shape of a table, and [`DEC-81`](DEC-81-task-steps.md) with three steps · Decided by Kevin

The interface had some twenty rules and what measures them; the data had one line, *everything that comes in is validated*, and nothing on the shape of a
table. Products came out with a row for each alike thing, records with no types, and one datum validated in several ways, all with their tests green.

| Decided | Why |
|---|---|
| **Eight questions per table, and a pattern chosen by them** ([`ARCH-40`](../foundations/architecture/data-modeling.md)) | General: they do not come from one product |
| **They are asked in `specify` and `architect`, kept in `build` and tried in `verify`** | The first are the client's; the rest, the team's |
| **One row per table in `tables.md`** | Whether a table was thought over can be read, in a new product and in one that exists |
| **`pedd check` says what each table leaves open, as a warning** | An agent is not asked to remember |
| **A validator is chosen when the project starts, Zod recommended** ([`ARCH-41`](../foundations/architecture/validation.md)) | One rule per kind of datum, for the UI, the API and the MCP |
| **Tests go by what is tried** ([`ARCH-10`](../foundations/architecture/testing.md#by-case)) | A test per criterion only proves the good path |

| Option | Discarded, and why |
|---|---|
| All of it in the project | Each one would learn it again |
| All of it in the template | A product that exists, or with another technology, would not have it |
| How many rows in three years | Nobody knows; *what happens with thousands* has an answer |
| `pedd check` fails | Some tables are right as they are: a person says so |

The other parts of a product (access, saving, reading, publishing, errors) follow, one at a time.
