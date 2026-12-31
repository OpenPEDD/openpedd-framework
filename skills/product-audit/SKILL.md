---
name: product-audit
description: Go over a product that exists, from the screen to the database, and say what breaks it - the questions of the whole product (copies, keys, who is told, what happens twice), then each action and each table - with the file that proves each answer, what can only be seen outside, and the gaps ordered by what they cost. Use when someone asks to audit, diagnose or review a whole project ("hacé un diagnóstico del proyecto", "qué le falta a esta app", "is this product safe to run", "revisá las buenas prácticas"), when a project starts using OpenPEDD, or before a launch. It changes no code; a person decides what is closed.
---

<!-- Source: OpenPEDD spec ARCH-46 v1.0 (the questions of the product), ARCH-42 v1.1 (the sectors), ARCH-40 v1.1 (tables), DEC-86 v1.0, DEC-87 v1.0. Change those first, then this file. -->

# Product audit

You say what a product that exists is missing, with proof, and in the order of what it costs. **You read; you change no code, run nothing
against production, and open no key.** A name is no proof: *has a backup script* is not *there are copies*.

## 1. The questions of the product

1. `pedd questions --write`: the sheet, `foundations/architecture/product-questions.md`, with a row for each question, and what each asks to look at.
2. An earlier audit is a list to check, never to copy: what it found may be closed by now.
3. Answer each from the code. With many, split them among agents by what they cost (`data`, `money`, `access`, `stop`), each reading the code for itself.

| What you found | Answer | Proof |
|---|---|---|
| It is kept, and you read where | How, in a line | The file or the test, by its path in backticks |
| It is kept in some places, or the code shows half and the rest is outside | `partly:` what is kept, and what it does not reach: how many of how many, or what is left to look at outside | Of what is kept |
| It is not there | `missing:` what, and what you searched | — |
| Nothing of it can be seen from the code: a plan, a key, a date | Empty: it is asked in step 5 | — |
| It cannot happen in this product | `does not apply:` why | — |

**Count, never sample**: *9 of the 31 actions that create carry a key* says something; *some do* does not. Get the list from the code with one search (each exported action, each route, each job, each delete) and
write the search beside the count. What a library does by default counts as code: read the version installed here; if it is not installed, say it was not seen.

**One question may have several gaps of very different cost**: the sheet has the answer in a line, the report has each gap apart. Who closes one, and when, is not yours to write.

## 2. Each action, each job and each way in

**This is where most of what costs money is found: do not leave it out.** List them from the code, all of them. For each, the eight what-ifs (`pedd read sectors`):

| What if… | Ask of it |
|---|---|
| it is missing or zero | Is a value nobody set made up? Is an error caught and turned into empty? |
| someone else | May they do it, and to this one? Do the IDs that came belong together? |
| twice, or two at once | Is the limit in the database, or only on the screen? |
| it goes back | Is it undone by another entry, and once? Is what comes back from the browser trusted? |
| another type | A part of a payment, a date read two ways, a row of a file nobody understood |
| thousands | Does it read everything? |
| halfway | Two places change: what if only one does, and what does trying again answer? |
| another day | Whose day is it, also with no signal, past midnight? |

Start with those that move money or stock, then those that give access, then the rest. Write only what fails: the
action, its file and line, and **what a person would live**: *two sellers take the last box at once, and both are told yes*.

A mistake found is looked for in all of its siblings before it is written. Then two looks no question gives:

- **What was decided and is no longer so**: go over the decisions that name how something is done, and open that code. The same for the rules the project wrote for itself.
- **What a rewrite dropped**: when a function or a screen replaced another, compare them: a trace, a notice or a check may be gone.

## 3. What is written against what is built

`pedd check --only written --all` names each step of a flow with no other way and no why. Then, for each PRD, in both directions:

- **Built and not written**: each case its tests try, each refusal of its actions and of the database, each message of error. One that is no alternative nor exception of a flow is a line of the list.
- **Written and not built**: each step, alternative and exception with no code that does it.

The list says, for each: the flow and its step, what happens, the file. It is not a gap of the product by itself: **where the two differ, ask which is right**, never write the PRD from the code on your own.

## 4. Each table

`pedd check --only tables --all`: with no ORM it reads none of them, and says so, which is no pass. And the eight questions of a table ([ARCH-40](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/data-modeling.md#existing)).

## 5. What only a person can see

One list for whoever holds the accounts: what to open, where, and what to write back. *Supabase, the project, Database, Backups: is there one, and of which day?* What they answer goes in the sheet as
`outside:`, the place and the day. Until then it is open: never assume that it is there.

## 6. The report

In `changes/<DEV>/reports/product-audit.md`, for a person who decides and may not program:

1. **In short**: what may be lost today, in three lines.
2. **The gaps**, by what they cost, each with the question that led to it: what is missing, what a person would live, where, its size: *small*, one place; *medium*, several with their tests; *large*, it changes how
   the product works. One that no question asks goes here too, marked so: it may be a question that is missing.
3. **The actions gone over**, one row each, and what was found in it.
4. **The eight what-ifs**, one row each: how well this product answers.
5. **What only you can see**, from step 5.
6. **What is written and what is built**: how many of each, by PRD, and the list.
7. **What was not looked at**, and why; and what looked like a gap and was not.

Before you hand it over, take each gap marked `data`, `money` or `access` and try to prove it wrong in the code. One that falls goes out.

Then ask which are closed, and in what order. Each is a change of its own, with the test that fails today.

## Never

- Write a gap you did not see in the code, or a figure you did not count.
- Copy a key, a password or a person's data into the report.
- Say *it is fine* of what you could not look at.
