---
title: Modeling the data
description: ARCH-40 · The eight questions each table answers, the patterns to choose from, what is checked alone, and how a product that exists is gone over
owner: Kevin
version: "1.1"
updated: "2026-12-30"
---

# ARCH-40 · Modeling the data

**No table is made before its eight questions are answered**: the shape of a table is what costs most to change later
([`DEC-83`](../../decisions/DEC-83-data-model-and-validation.md)). What a table is stays in its [entity](items/entities.md), and whose it is in
[Data](items/data.md); here is how it is given its shape.

## The eight questions [#questions]

| # | Question | If not | Asked in |
|---|---|---|---|
| 1 | What does one row represent? | It cannot be said in one sentence, or a column says which of several things it is: it is several tables | `specify`, with real cases |
| 2 | Is each one told apart, or are they alike and it is enough to count them? | Alike: one row with how many | `specify` |
| 3 | What makes it unique, besides an invented number? And once one was removed, may another take its place? | The same thing is entered twice, or can never be entered again | `specify` |
| 4 | Must it be remembered how it was before? | The past changes when a price does | `specify` |
| 5 | What happens with thousands? | It is read in parts, added up in the database, or kept as a quantity | `architect` |
| 6 | Does each datum have its type and its limits, in the database? | It is kept as text or JSON, and anything fits | `architect` |
| 7 | Is it kept or worked out, and does it live in one place? | Two copies differ one day | `architect` |
| 8 | Do all its columns hold for every case? | Half are empty: a table per kind | `architect` |

The first four are the client's, asked with their own cases; the last four, the team's.

## The patterns [#patterns]

Chosen by the answers. **A table that follows none says why.** Sources in [`MKT-49`](../market/data-modeling.md).

| When | Pattern | Not when |
|---|---|---|
| Alike things that are counted | `quantity`: one row for what is alike, with how many; it is added to and taken from, never written over | Each one has its own number, or its own history |
| Each one with its own number | `unit`: a row for each | Nobody would notice if two were swapped |
| Money, stock, points | `entries`: each change is a row, and the balance is their sum, checked | Only the last value matters |
| An order, an invoice | `header and lines` | It only ever has one line |
| A price, a rate, a setting that changes | `dated`: the value with the day it holds from | Nobody asks what it was |
| What a document said that day | `snapshot`: a copy that never changes, said to be one | The value of today is wanted |
| Someone who is a customer and a supplier | `one party, many roles` | They are never the same one |
| Kinds that share little | `table per kind`: what they share in one, what is of each in its own | They differ in one or two columns |
| Something with steps | `states`: a closed list, each with a way out ([Entities](items/entities.md)) | It only ever is or is not |
| What was read from a document or another system | `source apart`: as it came, in its table; the business uses what it confirmed | It is typed by hand |

## Where it is written [#tables-md]

`foundations/architecture/tables.md`, one row per table but those that are only the system's:

```markdown
| Table | One row is | Told apart by | Pattern | Accepted |
|---|---|---|---|---|
| `stock` | What there is of a lot in a room | Lot and room | quantity | |
| `activity` | Something somebody did | Nothing: two may be alike | entries | apart: it is a log |
```

`Accepted` names the question a check asks and why it is right as it is. **A warning is corrected or accepted, never left.**

## What is checked [#checks]

`pedd check`, `tables`, from what the [ORM](items/data.md#orm) keeps; always warnings, since a person decides. `--all` names every table:

| Word | Found | Question |
|---|---|---|
| `apart` | Only an invented number is unique | 2 · 3 |
| `typed` | The record, or part of it, is kept as JSON | 6 |
| `limit` | An amount no rule of the database bounds | 6 |
| `relation` | A column names another row, and nothing checks it is there | 6 |
| `index` | A relation with no index | 5 |
| `optional` | Eight columns or more, and over half may be empty | 8 |

Indexes, uniques and limits are read from Drizzle only: of Prisma, those three say nothing. **Rows that differ only in their number** are seen in the
data, not in the schema: `scripts/same-rows.sql`, on a local database with the example data. An index made by hand in a migration is not in what Drizzle keeps: it is said in `Accepted`. A handful is enough: it does not wait for thousands.

## A product that exists [#existing]

It is gone over once, table by table, and then only what changes:

| # | Step | Leaves |
|---|---|---|
| 1 | Its ORM is named in `views.data-model`; with none, it [moves to one](drizzle.md) first, since tables in SQL are not read | Every table, read |
| 2 | `pedd check --only tables`, and `same-rows.sql` on example data | The warnings |
| 3 | An agent answers the eight questions of each table from the code and the entity; what they do not say is asked | `tables.md` |
| 4 | Each difference is one of three: right as it is, *accepted*; wrong and cheap, a `chore`; wrong and costly, a development of its own, with its migration | A list a person orders |
| 5 | Data already kept wrong is looked for before the fix is called done: a fix does not repair what was written before | What to repair |

First what moves money or stock, then what grows, then the rest.

## Decisions

| # | Decision | Discarded, and why | Status | Date |
|---|---|---|---|---|
| 1 | The questions are general, and a pattern is chosen by them | A rule per mistake seen: the next one is another | accepted | 2026-12-30 |
| 2 | The checks warn, never fail | A log needs no other key, and a list of settings may repeat a value: a check cannot tell | accepted | 2026-12-30 |
