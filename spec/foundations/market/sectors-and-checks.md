---
title: What is checked in each part of a product
description: MKT-50 · What OWASP ASVS asks of validation, business logic, sessions, authorization, data and errors, and the limits that cut a read in silence. Surveyed 2026-12-30
owner: Kevin
version: "1.0"
updated: "2026-12-30"
---

# MKT-50 · What is checked in each part of a product

Surveyed on 2026-12-30 for [`DEC-84`](../../decisions/DEC-84-sectors-and-what-ifs.md). Seven chapters of [OWASP ASVS 5.0](https://github.com/OWASP/ASVS/tree/v5.0.0/5.0/en)
were read, their levels 1 and 2; the others (encoding, frontend, authentication, tokens, OAuth, cryptography, communication, configuration, coding) were not.

## What the standard asks

| Part | Asks | Number |
|---|---|---|
| Validation | In a trusted service layer, against what is expected; related data make sense together | 2.2.1 to 2.2.3 |
| Business logic | Steps in their order, whole or rolled back, and what is limited is never given twice | 2.3.1 to 2.3.4 |
| Too much use | Something holds back too many calls, garbage and what costs money | 2.4.1 |
| Files | A size it can bear, the content is what the extension says, and the name given is not used as a path | 5.2.1 · 5.2.2 · 5.3.2 |
| Sessions | Checked in the back end; over for good on leaving, and all of them when the account is disabled | 7.2.1 · 7.4.1 · 7.4.2 |
| Authorization | By action, by row **and by field**, and it may depend on the state of the thing | 8.1.2 · 8.2.1 to 8.2.3 |
| Data | What is sensitive is identified and classified, and what each level needs is written | 14.1.1 · 14.1.2 |
| Errors | Logged; the person gets a plain message, with nothing of the inside; it never goes on as if all were well | 16.3.4 · 16.5.1 · 16.5.3 |
| Logs | When, where, who and what, with no sensitive data | 16.2.1 · 16.2.5 |

## What cuts a read, or breaks it

| Tool | Limit | Source |
|---|---|---|
| PostgREST, the API of Supabase | `db-max-rows`, *a hard limit to the number of rows*: none by default, and set by whoever hosts it. What is over is not sent, and it is no error | [Its configuration](https://github.com/PostgREST/postgrest/blob/main/docs/references/configuration.rst), read |
| Postgres | 65,535 parameters in one query: a list of ids sent one by one stops working there | [`limits.sgml`](https://github.com/postgres/postgres/blob/master/doc/src/sgml/limits.sgml), read |

## Known answers

| For | Is done | Source |
|---|---|---|
| The same request sent twice | A key made by who sends it: the second gets the answer of the first; another content with the same key is an error | [Stripe](https://docs.stripe.com/api/idempotent_requests), by search |
| A tool an agent uses | Its input has a schema; a person should be able to refuse a call; what a tool says of itself is not to be trusted | [Model Context Protocol, tools](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/specification/2025-11-25/server/tools.mdx), read |

*By search* comes from the summary of a search: to confirm before quoting it.
