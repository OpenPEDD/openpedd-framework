---
title: When it goes another way
description: ARCH-45 · Every step has a way out, what is outside may not answer, what was published is seen working, and no failure passes in silence
owner: Kevin
version: "1.2"
updated: "2026-12-31"
---

# ARCH-45 · When it goes another way

Four of the [sectors](sectors.md) of a product. Sources in [`MKT-50`](../market/sectors-and-checks.md).

## Every step has a way out [#ways-out]

Asked of each step of a process and of each state of an entity, in the client's words. **An answer that does not apply is said, not left.**

| Asked | Its usual answer |
|---|---|
| There was none, or less, or more than expected? | Zero is an answer, and what was there is what counts |
| It was a mistake? | Who did it undoes it while nobody went on from there; after, someone with more power does. Money is corrected with another entry, never erased |
| It was cancelled while someone was at it? | It is said to them, and what already left has where to come back to |
| Someone did it already? | It is said, and it is not done again |
| Who has it cannot go on? | They let it go, and another takes it |
| It arrives late, after the day or the month was closed? | It is decided here: whether it opens, who opens it, or where it goes |
| Something it needs was retired? | What was under way ends as it began |
| What it leaned on is undone later? | What was paid with it is owed again |

A state that can be entered and not left is a mistake of the definition, unless it is a last one.

## What is outside [#outside]

[Integrations](items/integrations.md#no-answer) says what happens when a service does not answer. Besides:

| Rule | Why |
|---|---|
| *Sent*, *charged*, *saved* are said when it was confirmed; before, *on its way* | People act on what the screen says |
| It is tried again with longer waits each time, for as long as the matter is worth; when it is given up, someone is told | Five tries in five minutes lose every mail of a short outage |
| Every call outside has a time limit, and none is made with a transaction open | One that does not answer holds the connections of everyone |
| Each part of a job that runs alone fails alone | One that breaks takes the charges of the day with it |
| **Each run leaves a sign, and something outside looks for it** | A job that never started raises no error |
| **No answer is *we do not know*, never *no*** | It is charged again, and it had been charged |
| What must agree is compared alone, each night, and someone gets the difference: it reports, never repairs | A wrong balance gives no error |
| What failed is seen by who can solve it, with what to do | A list nobody looks at is silence |
| A test looks at what went out, never at the mark that says so | The mark was there, and the mail was not |

## Publishing [#publishing]

How a change reaches each environment is [Release](release.md). Besides:

| Rule | Why |
|---|---|
| Publishing applies the migrations, all or none, before the new code answers. What cannot go inside a transaction, such as an index made with no pause, goes in a step of its own | Code that asks for a table that is not there |
| **Something signs in and opens the main screens before people get the new version, and again after; someone is told if it does not** | It was down for hours and nobody knew |
| A publication that failed reaches a person by name | A red mark on a page nobody opens |
| What is set by hand outside the code is written, with who set it | It is missing in the next environment |
| The one before still works with the new database, and an old screen that is open is told to reload | People do not close their tabs |
| The tests run on each change, those of the database too | A test that does not run protects nothing |

## No failure in silence [#in-sight]

| Rule | Why |
|---|---|
| Each unexpected error leaves its trace: when, who, where, what they were doing; with no personal nor secret data. The errors of a database carry the values of the query: they are taken out | It cannot be repaired without it |
| Someone is told, by name, of what stops people from working | They find out from the client otherwise |
| The person reads what happened and what to do, in their words, with a code to ask by; never what the database said | It says nothing to them, and too much to others |
| A connection that drops is taken up again; it does not end the process | One idle connection took down who was working |
| When in doubt it stops: a check that could not run is not a yes | It lets through what it was there to stop |

## What is checked

| Found | By |
|---|---|
| A step with a question of the first table unanswered | `specify`, before it closes; `verify`, reading |
| A state with no way out | [Entities](items/entities.md#checks) |
| A failure caught and not told | `verify`, with the [state lens](review-lenses.md#the-default-items); a lint rule |
| A publication nobody saw working | The pipeline, after it publishes |
