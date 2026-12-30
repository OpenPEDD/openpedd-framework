---
title: Validating what comes in
description: ARCH-41 · Each kind of datum has one schema, used by the UI, the API and the MCP, and one table of values that try to break it
owner: Kevin
version: "1.1"
updated: "2026-12-30"
---

# ARCH-41 · Validating what comes in

**A datum has a kind, and a kind is validated the same everywhere** ([`DEC-83`](../../decisions/DEC-83-data-model-and-validation.md)). The library is
chosen when the project starts, Zod by default, and named in `validation` of `workspace.yaml`.

```
UI ─┐
API ─┼─▶ the action: validates, checks the permission, saves ─▶ the database: type and limits
MCP ─┘
```

| Rule | Why |
|---|---|
| **The server validates always, in the action**; a form does too, only to say it sooner | Whoever calls the API or the MCP never sees the form (OWASP ASVS 5.0, 2.2.2) |
| **One schema per kind**, used by every form and every access point | Two rules for one phone let in what the other refuses |
| **It starts from the table's column and is completed by hand** | The column gives type, length and choices; not the comma of an amount, a day that exists, an empty name, nor a number below zero ([tried](../market/data-modeling.md#what-a-validator-takes-from-a-schema)) |
| **One field per kind in the catalog**, that shows and reads it the same way | An amount typed `12,5` is never read as 125 |
| **What it refuses, it says in the person's words**, beside the field ([`RULE-39`](../rules/interaction.md#rule-39)) | The error of the database reaches nobody |
| **What is of another type is refused, never emptied nor turned into something near** | A number where a list went erases the list |
| **The database refuses it too**: its type, its limits | What does not go through the action also counts |

## The values that try to break it [#values]

Each kind is tried **once** with all of its row, as a `unit` test of its schema. A screen tries only that its field uses the kind.

| Kind | Tried with |
|---|---|
| Any | Nothing, only spaces, the wrong type, one over its limit, one under it |
| Text | Numbers alone, accents, `ñ`, emoji, quotes, `<b>`, `%` `_` `\`, line breaks, a hundred thousand characters |
| Quantity | Zero, below zero, a decimal, one enormous, letters |
| Money, percentage | `12,5` · `12.5` · `1.234,50` · `1,234.50`, typed and pasted; below zero; over 100 %; three decimals |
| Date | One that does not exist (`2026-02-31`: many readers of dates take it, and move it to March), 29 February, the other order of day and month, the last minute of a day in the business's time zone, another year |
| Mail, phone, document | With spaces, hyphens and dots, in capitals, a digit less, the same one written another way |
| Choice | One not in the list, one retired |
| File | Another type with its name changed, empty, over the size, a name with accents |

## What is checked [#checks]

| Found | By |
|---|---|
| A product with tables that names no validator | `pedd check`, `tables`: a warning |
| An action that saves what it was given without its schema | `verify`, reading, with the [data lens](review-lenses.md#the-default-items) |
| A kind with no test of its row | `verify`, reading |

## Decisions

| # | Decision | Discarded, and why | Status | Date |
|---|---|---|---|---|
| 1 | Zod is proposed; Valibot and ArkType are offered | Only Zod: a running product may have another, and the rule is what matters | accepted | 2026-12-30 |
| 2 | Every value once per kind | Every value in every field of every screen: hours in a browser, for the same answer | accepted | 2026-12-30 |
