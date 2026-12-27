---
title: The steps of a task
description: ARCH-38 · What each task must leave, by what it touches; a project's Additional Rules; how a step is proved and when a task closes
owner: Kevin
version: "1.0"
updated: "2026-12-27"
---

# ARCH-38 · The steps of a task

What a task still lacks, and what comes next, at any moment ([`DEC-81`](../../decisions/DEC-81-task-steps.md)). It follows
[the definition checklist](checklist.md), once there is nothing left to define.

## The file [#the-file]

`changes/<DEV>/tasks.md`, on the development's branch. `build·tests` writes each task; `pedd task DEV-nnn steps` adds its steps.

```markdown
## 1.1 · Filters of the invoices list

Covers: FR-BIL-03, FR-BIL-03.AC1
Touches: screen
Blocked by: none

| Step | State | Proof |
|---|---|---|
| Tests | done | FR-BIL-03.AC1 green |
| Phone | not applicable | Only an internal panel, on a computer |
| Lazy loading | missing | |
```

**`Touches`** · `screen`: something a person sees · `write`: something a person changes from a screen · `action`: something a role may do: a route, an endpoint, a tool of an agent · `data`: a table, a column, a migration · `service`: an outside service · `job`: something that runs with nobody waiting · `none`: none of these. A project may add its own, such as `money`, by applying a rule to it.

A step only this task needs is one more row. Whatever it touches, it also gets those of `every`.

## OpenPEDD's steps [#ours]

| Step | Applies to | The task leaves | Proved by | From |
|---|---|---|---|---|
| Migration | `data` | It goes forward, and works with the code before it and after it | It runs on a copy of the data | [`ARCH-08`](release.md#migrations) |
| Access to the data | `data` | Each new table has its access rule, and its entity its fields and states | A test per role that reaches it | [`ARCH-10`](testing.md) |
| Permissions | `action` | The server decides who may do it, not the screen | A test allowed and one denied, per role | [`ARCH-10`](testing.md) |
| Valid data | `action` | Everything that comes in is checked and has a limit | A test with wrong data | [`ARCH-14`](review-lenses.md) |
| Service failure | `service` | It says what happens when the service is slow, fails or answers twice | A test for each, on the provider's sandbox | [`ARCH-10`](testing.md) |
| Repeated and cut runs | `job` | Run twice, or cut in the middle, it leaves the same result | A test of each | [`ARCH-10`](testing.md) |
| Tests | `every` | The task's locked tests pass | The tests, green | [`ARCH-10`](testing.md) |
| Catalog pieces | `screen` | It is made of the catalog, with nothing alike built apart | scan-pieces: nothing new | [`RULE-33`](../rules/interface.md#rule-33) |
| Every state | `screen` | Loading as a skeleton of its size, empty, error, no permission and the rest it can reach | The sweep, state by state | [`RULE-32`](../rules/interface.md#rule-32) |
| Story per state | `screen` | Each piece it adds or changes has a story for each state, and every story opens | The catalog's own check | [`RULE-33`](../rules/interface.md#rule-33) |
| Answer of each change | `write` | It shows at once when the result is known; if it fails, it goes back and keeps what was typed | A test where the write fails | [`RULE-34`](../rules/interface.md#rule-34) |
| Two people at once | `write` | Nobody's change is overwritten in silence | A test with an old version | [`RULE-41`](../rules/interaction.md#rule-41) |
| Phone | `screen` | It fits and is used with a finger | The sweep at the smallest width | [`RULE-46`](../rules/mobile.md#rule-46) |
| Accessibility | `screen` | It is used by keyboard, and a screen reader says what is there | axe with nothing serious, and a walk by keyboard | [`RULE-32`](../rules/interface.md#rule-32) |
| Texts | `screen` | No text written in the code, and every key in every language | The project's check of keys | [`ARCH-10`](testing.md) |
| Project checks | `every` | Lint, types and what the pipeline runs | The pipeline, on what it touched | [`ARCH-11`](pipeline.md) |
| Definition up to date | `every` | What changed, and each new word, state or permission, is written where it belongs | The commit's Spec section | [`RULE-10`](../rules/cycle.md#rule-10) |

## Additional Rules [#additional-rules]

**What this project decided about how it is built, and every task must keep.** They live in `foundations/architecture/rules.md`, the
`Architecture Rules` ([`ENT-02`](../domain/foundation.md)), never in the framework's files.

| Rule | Applies to | The task leaves | Proved by | Decided in |
|---|---|---|---|---|
| Lazy loading | screen | What is below the first view loads when it comes near | `pnpm perf` | `ADR-nn` |
| Voided, never deleted | money | A deleted movement stays in sight, voided, with who and why | A test | `RULE-nn` |

| Case | Is written |
|---|---|
| One of ours, stricter or with its command | A row with its name: the cells it fills take the place of ours |
| One of ours that this project does without | A row in `## Steps switched off`: the step, and why |
| Something true of one task only | A row in that task, not here |

**A rule enters when it changes what a task leaves, and someone can say whether it was met.** *Clean code* is not one. Optimistic
updates and skeletons are ours already. Usually asked of a project: what loads later, how much a list brings at once, what is kept in
cache and until when, what is recorded of each change, which errors are reported, what sits behind a flag.

## When a step is settled [#settled]

| State | Settles it when it says |
|---|---|
| `done` | Its proof: the test, the command, the file |
| `not applicable` | Why |
| `missing`, or any other | — |

**When `Proved by` is only a script of the project's `package.json`, as `pnpm perf`, the tool runs it**: `pedd task DEV-nnn prove 1.1` writes
`done`, with the script and the commit, or leaves it `missing` and shows why. It runs only when asked, and nothing else a document says:
a spec is text, not code.

## The next step [#next-step]

`pedd status DEV-nnn`, once the definition is settled: each task with how many steps it has settled, then the first open task that waits
for none, step by step, with what the next asks and how it is proved. **The agent says it in the person's words.**

## Closing a task [#closing]

`pedd task DEV-nnn close 1.1` writes `Status: closed`, and refuses while a step is open. The commit of the task carries it.

`pedd check`, `tasks`, fails when:

| Found | Why |
|---|---|
| A closed task with a step open, or without one its rules ask for | A rule written later opens it again. What the base already had is not asked |
| A task of this branch that does not say what it touches, or names what no rule applies to | It would get no steps |
| An additional rule with a cell missing, or a step switched off with no reason | Nobody could say whether it was met |
