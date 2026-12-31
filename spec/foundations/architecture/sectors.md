---
title: The sectors of a product
description: ARCH-42 · The 13 parts of a product that are checked, from the screen to the database, the rule of each, and the eight what-ifs every one answers
owner: Kevin
version: "1.1"
updated: "2026-12-31"
---

# ARCH-42 · The sectors of a product

**A product breaks in the places nobody asked about.** Each part has one general rule, and answers the same eight questions
([`DEC-84`](../../decisions/DEC-84-sectors-and-what-ifs.md)). A mistake already seen is a trial of these rules, never a rule of its own.

## The eight what-ifs [#what-ifs]

| # | What if… | Of each action, table and screen | Asked in |
|---|---|---|---|
| 1 | it is missing, empty or zero? | Is empty the same as zero here? Is *none* said, or *could not read it*? | `specify`, of the client |
| 2 | someone else does it, or someone who may not? | May they do this kind of thing, and to **this one**? | `specify` |
| 3 | it happens twice, or two at once? | What makes it once? What is locked meanwhile? What does the second one see? | `specify` |
| 4 | it has to go back? | How is it undone without deleting, and once? | `specify` |
| 5 | what comes is of another type or form? | What is done with what can be read two ways? | `architect`, by the team |
| 6 | there are thousands? | Was it tried with them, and is it cut if it takes too long? | `architect` |
| 7 | it is cut or fails halfway? | What stays saved? What does the person see if nobody knows? Who is told? | `architect` |
| 8 | it is another day, month, year or hour? | Whose day is it? Is it still true in a screen left open? | `architect` |

**They are asked of the product as a whole too**, once: a copy, a key, who is told of a failure belong to no action
([the questions of the product](product-questions.md)).

**Each is answered with a test, or with *does not apply* and why.** What is tried for each, and at which level, is in
[Testing](testing.md#by-case). A table has eight questions of its own besides, on its [shape](data-modeling.md#questions).

## The sectors [#sectors]

| Part | Sector | Its rule | Written in |
|---|---|---|---|
| **Screen** | Entering data | A datum has a kind, and a kind is validated the same everywhere | [`ARCH-41`](validation.md) |
| | States of a screen | It shows what really happened | [`RULE-32`](../rules/interface.md#rule-32), [`RULE-34`](../rules/interface.md#rule-34) |
| **Way in** | Identity and session | Who it is, is checked on each request | [`ARCH-44`](access.md#session) |
| | Access points: UI, API, MCP | One action, many ways in, the same answer | [`ARCH-44`](access.md#ways-in) |
| **Back end** | Permissions | What is not allowed is forbidden, and the product and the database answer the same | [`ARCH-44`](access.md#permissions) |
| | Rules and steps | Every step has a way out | [`ARCH-45`](failures.md#ways-out) |
| | Saving | Whole or nothing, once, and only what was asked | [`ARCH-43`](reading-and-saving.md#saving) |
| | Services and jobs | *Done* is said when it happened | [`ARCH-45`](failures.md#outside), [Integrations](items/integrations.md) |
| **Database** | The model and its types | One row, one fact; each datum with its type and its limits | [`ARCH-40`](data-modeling.md) |
| | Reading | Each query asks for its own, and arrives whole or fails | [`ARCH-43`](reading-and-saving.md#reading) |
| | Protected data | Each one receives only what they may see | [`ARCH-44`](access.md#fields) |
| **All of it** | Publishing | What was published is seen working | [`ARCH-45`](failures.md#publishing) |
| | Failures | None passes in silence | [`ARCH-45`](failures.md#in-sight) |

## When each is asked

| Stage | Does |
|---|---|
| `specify` | The what-ifs 1 to 4 of each step, in the client's words; which data not everyone may see |
| `architect` | The what-ifs 5 to 8, and the sectors the development touches; for each, its rule and how it is proved here. What this project does otherwise goes to its [Additional Rules](task-steps.md#additional-rules) |
| `build-tests` | A test for each what-if that applies |
| `build` | The [steps of each task](task-steps.md#ours) |
| `verify` | Each sector touched, by its [lens](review-lenses.md): what was answered *does not apply* first |

**A fix looks for its siblings**: the same mistake in the rest of the code, before it is closed. What none of this prevents is a rule misunderstood: that is
found with a case of the client in real figures, turned into a test, and with a day of each role walked on the screens before they are built.
