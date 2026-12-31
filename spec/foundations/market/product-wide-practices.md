---
title: What a product needs besides its actions
description: MKT-51 · Copies, keys, repeated requests, sums under a lock, jobs that never ran, publishing and old screens; what the makers document and what was measured. Surveyed 2026-12-31
owner: Kevin
version: "1.0"
updated: "2026-12-31"
---

# MKT-51 · What a product needs besides its actions

Surveyed on 2026-12-31 for [`DEC-86`](../../decisions/DEC-86-questions-of-the-product.md), over a product in Next.js, Postgres on Supabase, and Vercel.

## Documented

| What | Source |
|---|---|
| Deleting a Supabase project deletes its copies, and they do not hold the files uploaded | [Backups](https://supabase.com/docs/guides/platform/backups), read |
| A project restored into another starts its scheduled jobs alone | [Clone a project](https://supabase.com/docs/guides/platform/clone-project), read |
| An agent is given one project, and read only | [Supabase MCP](https://supabase.com/docs/guides/ai-tools/mcp), read |
| The `postgres` user of Supabase skips the policies by row | [Row security](https://supabase.com/docs/guides/database/postgres/row-level-security), read |
| Postgres has its limits of time off by default | [Client settings](https://www.postgresql.org/docs/current/runtime-config-client.html), read |
| An index made with no pause cannot go inside a transaction | [`CREATE INDEX`](https://www.postgresql.org/docs/18/sql-createindex.html), read |
| TanStack Query keeps a change made with no signal and sends it when it is back | [Mutations](https://tanstack.com/query/latest/docs/framework/react/guides/mutations), read |
| React empties a form when its action ends, also with an error it returned | [`form`](https://react.dev/reference/react-dom/components/form), read |
| Checking the page does not protect its actions | [Next.js, data security](https://github.com/vercel/next.js/blob/v16.5.3/docs/01-app/02-guides/data-security.mdx), read |
| Eight notices of Next.js of 2026-12-15 were not in the audit of npm on 2026-12-31 | [Next.js 16.5.2](https://github.com/vercel/next.js/releases/tag/v16.5.2), read |
| A repeated key with the same data, with other data, and still under way are three cases | [Idempotency-Key](https://github.com/ietf-wg-httpapi/idempotency/blob/main/draft-ietf-httpapi-idempotency-key-header.md), read; a draft that expired |
| What is delicate is confirmed with its amount and its destination, once | [OWASP](https://github.com/OWASP/CheatSheetSeries/blob/master/cheatsheets/Transaction_Authorization_Cheat_Sheet.md), read |
| Vercel may skip a scheduled run, and leaves publishing off after a rollback | [Cron](https://vercel.com/docs/schedules/cron-jobs/manage-cron-jobs), [rollback](https://vercel.com/docs/instant-rollback), by search |
| In 2026 an agent deleted a production database with a key it found | [Railway](https://blog.railway.com/p/your-ai-wants-to-nuke-your-database), by search |

## Measured

Once, on a local Postgres 16: the ratio counts, not the figure.

| Tried | Result |
|---|---|
| A limit of 100 and two at once, each in its transaction | 140; with the row of the customer locked first, 100 |
| A migration waiting for its turn | A simple read waited 2.4 s behind it; with a limit, 0.24 s |

## Left out, at this size

Hexagonal layers, CQRS and event sourcing, a permission engine, Redis, Temporal.io, publishing to a part of the people, and the highest isolation everywhere: each adds pieces and answers none of
the eight what-ifs better.

*By search* comes from the summary of a search: to confirm before quoting it.
