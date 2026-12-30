---
title: Modeling the tables of a product
description: MKT-49 · What the industry asks of a table before it is made, how known products keep stock, what a validator takes from a schema, and what tools check alone. Surveyed 2026-12-30
owner: Kevin
version: "1.0"
updated: "2026-12-30"
---

# MKT-49 · Modeling the tables of a product

Surveyed on 2026-12-30 for [`DEC-83`](../../decisions/DEC-83-data-model-and-validation.md). **Read** is opened that day; **by search** comes from the
summary of a search, since the page could not be opened: to confirm before quoting it.

## What one row is

| Source | It says | How |
|---|---|---|
| Kimball's four steps, in [Microsoft's guide](https://learn.microsoft.com/en-ca/fabric/data-warehouse/dimensional-modeling-fact-tables) | *Declare the grain*, what one row represents, before anything else. A balance or a stock is added across things, never across time | By search |
| Odoo 17, [`product.py`](https://raw.githubusercontent.com/odoo/odoo/17.0/addons/stock/models/product.py) | A product is followed `By Unique Serial Number`, `By Lots` or with `No Tracking`, which is the default | Read |
| Odoo 17, [`stock_quant.py`](https://raw.githubusercontent.com/odoo/odoo/17.0/addons/stock/models/stock_quant.py) | A row keeps a `quantity` for a product, a location, a lot, a package and an owner; what comes in or goes out is added to it under a lock | Read |

## Known patterns

| Pattern | Source | When | How |
|---|---|---|---|
| Entries that add up to a balance | Fowler, [Accounting Entry](https://martinfowler.com/eaaDev/AccountingEntry.html) | Each change is a new entry | By search |
| A value with the dates it holds | Fowler, [Effectivity](https://martinfowler.com/eaaDev/Effectivity.html) · [Temporal Property](https://martinfowler.com/eaaDev/TemporalProperty.html) | A few values change with time, and that matters to the business | By search |
| A log of changes | Fowler, [Audit Log](https://www.martinfowler.com/eaaDev/AuditLog.html) | The simplest; less useful the more the product reads the past | By search |
| A table per kind, or one for all | Fowler, [Class Table](https://martinfowler.com/eaaCatalog/classTableInheritance.html) · [Single Table](https://martinfowler.com/eaaCatalog/singleTableInheritance.html) Inheritance | One for all leaves empty what is of the other kinds. No source gives a number of columns to choose by | By search |
| One party, several roles | Silverston, [*The Data Model Resource Book*, vol. 3](https://www.oreilly.com/library/view/the-data-model/9780470178454/chapter-35.html) | A person may be customer, supplier and worker | By search |
| Not lists in a column, nor one key to several tables | Karwin, [*SQL Antipatterns*](https://www.oreilly.com/library/view/sql-antipatterns/9781680500073/f_0039.html) | — | By search |

## What an agent is told today

[Supabase's skill for Postgres](https://github.com/supabase/agent-skills/tree/main/skills/supabase-postgres-best-practices) (read, four of its six `schema-`
rules) asks for types, keys, constraints added safely and an index per foreign key, *which Postgres does not make alone*. **None says what a row
represents.** The advisors of [Supabase](https://supabase.github.io/splinter/0001_unindexed_foreign_keys) and [pglinter](https://pglinter.readthedocs.io/en/stable/rules/)
check relations with no index and tables with no key (by search).

## What a validator takes from a schema

`createInsertSchema` of `drizzle-orm/zod`, run on a table of Postgres with drizzle-orm 1.0.0-rc.6 and Zod 4. The package brings the same for Valibot, ArkType and TypeBox.

| It refuses | It lets through |
|---|---|
| A number where text goes, text or a decimal in an integer, one out of range, text over the column's length, a choice that is not in the list, what is missing | `12,5` and `abc` in a `numeric`, 40 digits in a `numeric(12,2)`, `31/02/2026` in a `date`, an empty name, a quantity below zero, five million characters in a `text` |

What no column says is dropped without an error. **The schema of the table is where a validator starts, never where it ends.**
