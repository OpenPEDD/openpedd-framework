---
title: Who gets in, and what reaches them
description: ARCH-44 · One action behind the UI, the API and the MCP; the session on each request, permissions in the product and in the database, and the data not everyone may see
owner: Kevin
version: "1.2"
updated: "2026-12-31"
---

# ARCH-44 · Who gets in, and what reaches them

Four of the [sectors](sectors.md) of a product. Who may do what is in [Permissions](items/permissions.md), how each one signs in, in
[Authentication](items/authentication.md), and the order of the controls, in [the system](items/system.md#controls); here is what always holds. Sources in
[`MKT-50`](../market/sectors-and-checks.md).

## The ways in: UI, API and MCP [#ways-in]

**An action is written once, and each way in only reaches it** ([`ENT-05`](../domain/contract.md)).

| Way in | Besides what is common |
|---|---|
| All of them | The same validation, permission, result and error. There is no way to the data that does not go through an action |
| UI | What it hides or disables is a help, never the protection |
| API | A key for each who uses it, with only what it needs, that can be taken away; a maximum of requests; lists by pages |
| An agent that builds it | Keys of development; of production, at most to look. **None that can delete it** |
| MCP | **An agent never does more than the person who let it in**; what is [delicate](items/permissions.md#delicate) is confirmed by a person; what it reads in a record or a document is data, never an order |
| A file | Its type by its content, its size before it is opened, a name of our own; private unless said |
| A notice from another system | Its signature is checked, and the same one twice is done once |

## The session [#session]

| Rule | Why |
|---|---|
| It is checked in the server on each request, not only on entering | Whoever left yesterday still has the screen open |
| Whether the person may is read then, not taken from the token | A role taken away stops at once |
| Leaving, changing the password or losing the access closes every session | One forgotten is a door open |
| An expired one says so, and what was typed is kept | An hour of work is lost otherwise |
| Too many attempts wait, through every way to sign in | The lock of one screen is not the lock of the service |

## Permissions [#permissions]

| Rule | Why |
|---|---|
| **What nobody allowed is forbidden**: an action with no permission written does not run | One is forgotten one day |
| **Everything the product lets someone do, the database lets them, and nothing more** | One of the two is wrong, and the person cannot work, or can do too much |
| It is tried on the real database, as each role: **also in each state of the thing, with none, with the last one, and with somebody else's** | Most of what fails is there, not in the common case |
| Whose it is comes from the session, never from what the browser sends | It is changed by hand |
| **The product enters the database with a user the database can refuse, and it is that one the tests use** | They passed as one user, and the product entered as the one who may do all |
| The API of the database does not write, unless the project decides it | It goes around the rules and the history |

## Data not everyone may see [#fields]

| Rule | Why |
|---|---|
| Each field some may not see is named from the start, **with everything it can be worked out from**: a cost, by the margin, the profit or a history | It is hidden in one place and read in another |
| It does not leave the server: not hidden on the screen, not sent | What was sent can be read |
| It is looked for where it also travels: a notice already sent, the history, a related record, a file, and the rows a total was added from | The screen that shows it was closed, and four others brought it |
| It is left out of addresses, titles, logs and messages | They end up where nobody thought |

## What is checked

| Found | By |
|---|---|
| An action or a page that does not ask for its permission | A check over the code, that lists them all; those with none are named, with why |
| A permission that the product and the database answer differently | A test that goes over [the matrix](testing.md#permissions), on the real database |
| A field in an answer to who may not see it | A test per role that looks at what arrived, not at the screen |
| A request changed, repeated, of a closed session or straight to the database | A test of each |
