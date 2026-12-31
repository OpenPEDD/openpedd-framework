---
title: The steps of a task
description: ARCH-38 · What each task must leave, by what it touches; a project's Additional Rules, stage by stage; how a step is proved and when a task closes
owner: Kevin
version: "1.3"
updated: "2026-12-31"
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
| Written first | `screen`, `write`, `action`, `job` | Before its code: the part of the flow it changes, and what leaves each of those steps, an alternative or an exception for each what-if that applies | The PRD and its flow, by path; the check `written`: nothing new | [`DEC-87`](../../decisions/DEC-87-written-first.md) |
| Shape of the table | `data` | Each table it adds or changes has its row in `tables.md`: what one row is, what tells it apart, its pattern | The check `tables`: nothing new | [`ARCH-40`](data-modeling.md) |
| Migration | `data` | It goes forward, and works with the code before it and after it | It runs on a copy of the data | [`ARCH-08`](release.md#migrations) |
| Access to the data | `data` | Each new table has its access rule, and its entity its fields and states | A test per role that reaches it | [`ARCH-10`](testing.md) |
| Permissions | `action` | The server decides who may do it, not the screen | A test allowed and one denied, per role | [`ARCH-10`](testing.md) |
| Valid data | `action` | Everything that comes in is checked on the server, by the one schema of its kind of datum, and has a limit | A test of each kind with the values that break it, and one per access point | [`ARCH-41`](validation.md) |
| Thousands of rows | `data`, `action` | What it reads arrives whole or fails, its totals are those of the list, and it answers in its time | A test with more rows than each tool in the way lets through | [`ARCH-10`](testing.md#by-case) |
| Whole, once, only that | `action`, `job` | It is saved whole or not at all, once though it is sent twice, and changes only what was asked | A test twice in a row, one at the same time, and one cut in the middle | [`ARCH-43`](reading-and-saving.md#saving) |
| Only what they may see | `data`, `action` | What arrives has no field the role may not see, nor one it is worked out from | A test per role that looks at what arrived | [`ARCH-44`](access.md#fields) |
| The way back | `action` | What it does can be undone or corrected, and leaves it as it was; or it says it cannot | A test that does it and goes back | [`ARCH-45`](failures.md#ways-out) |
| Fails in sight | `action`, `service`, `job` | What fails leaves its trace, and the person reads what to do | A test that makes it fail | [`ARCH-45`](failures.md#in-sight) |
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
| Paths and tests | `screen`, `write`, `action`, `job` | Each alternative and exception has its test, and each case a test tries is a path of the flow | A count: the paths of the flow, and the test of each | [`DEC-87`](../../decisions/DEC-87-written-first.md) |
| Project checks | `every` | Lint, types and what the pipeline runs | The pipeline, on what it touched | [`ARCH-11`](pipeline.md) |
| Definition up to date | `every` | What changed, and each new word, state or permission, is written where it belongs | The documents changed, by path or by ID; the check `written` | [`RULE-10`](../rules/cycle.md#rule-10) |

## Additional Rules [#additional-rules]

**What this project decided about how it is made, and the stage of the cycle that has to keep it.** They live in
`foundations/architecture/rules.md`, the `Architecture Rules` ([`ENT-02`](../domain/foundation.md)), never in the framework's files.

```markdown
| Rule | Stage | Applies to | Leaves | Proved by | Decided in |
|---|---|---|---|---|---|
| [Lazy loading](rules/lazy-loading.md) | design, build | screen | What is below the first view loads when it comes near, with its skeleton | `pnpm rule:lazy-loading` | ADR-nn |
| Voided, never deleted | specify, build | money | A deleted movement stays in sight, voided, with who and why | A test | RULE-nn |
```

**`Stage`** is one or more of `specify`, `architect`, `design`, `build-tests`, `build`, `verify`, `publish` and `measure`.

| Case | Is written |
|---|---|
| One of ours, stricter or with its command | A row with its name: the cells it fills take the place of ours; its `Stage` adds one, and it stays in `build` |
| One of ours that this project does without | A row in `## Steps switched off`: the step, and why |
| Something true of one task only | A row in that task, not here |

**A rule enters when it changes what a stage leaves, and someone can say whether it was met.** *Clean code* is not one. Optimistic
updates and skeletons are ours already. Usually asked of a project: what loads later, how much a list brings at once, what is kept in
cache and until when, what is recorded of each change, which errors are reported, what sits behind a flag.

### Where each part lives [#folders]

```
spec/foundations/architecture/
  rules.md                    every rule, one row each
  rules/lazy-loading.md       how it is done here, with an example: only for a rule its row does not explain
scripts/rules/
  lazy-loading.ts             what proves it: only for a rule a script can prove
package.json                  "rule:lazy-loading": "node scripts/rules/lazy-loading.ts"
spec/changes/DEV-nnn/
  stages.md                   those of each stage but `build`, settled for this development
  tasks.md                    those of `build`, in each task
```

An agent reads the rows of its stage, and opens only the documents they link. What a linter can check is a lint rule
([`ARCH-13`](review.md)), and `Proved by` names it.

### In each stage [#stages]

| When | Runs | Does |
|---|---|---|
| Every stage, before anything else | `pedd rules <stage>` | Says what the project asks of it. **It wins over the stage's own way of doing it** |
| A stage of a development, but `build` | `pedd rules design DEV-nnn --touches screen,write` | Writes in `stages.md`, under `## design`, those that apply to what it touches, each open |
| Before it ends | `pedd rules design DEV-nnn --prove` | Runs their scripts. The rest are settled by hand, [as any step](#settled) |
| `build` | `pedd task DEV-nnn steps` | Adds its own to each task |

### The script of a rule [#script]

| It | Is |
|---|---|
| Is called | By its name in `package.json`: `pnpm rule:lazy-loading`, alone in `Proved by` |
| Knows what it runs for | `PEDD_CHANGE` (the development's ID), `PEDD_STAGE` (`design`), `PEDD_TASK` (`1.1`; empty outside `build`). Run by hand it has none, and looks at everything |
| Answers | It ends with 0 when the rule is met. If not, with another number, and prints where and how to fix it |

## When a step is settled [#settled]

| State | Settles it when it says |
|---|---|
| `done` | Its proof: the test, the command, the file |
| `not applicable` | Why |
| `missing`, or any other | — |

**When `Proved by` is only a script of the project's `package.json`, the tool runs it**: `pedd task DEV-nnn prove 1.1`, or `pedd rules design DEV-nnn --prove`, writes
`done`, with the script and the commit, or leaves it `missing` and shows why. It runs only when asked, and nothing else a document says:
a spec is text, not code.

## A small request [#small]

A fix or a request with no definition also starts by its list: it takes the next `DEV-nnn`, with only its `tasks.md`; one task is enough, with what it touches.
**Nothing is written before the list, and nothing is said to be done with a step open.** The agent may keep a list of its own in the session, to
order itself: it goes with the session. The issue of the tracker shows people how far it is, one line per task, and never the steps.

## The next step [#next-step]

`pedd status DEV-nnn`, once the definition is settled: each task with how many steps it has settled, then the first open task that waits
for none, step by step, with what the next asks and how it is proved. A rule still open in any stage is said too. **The agent says it in the person's words.**

## Closing a task [#closing]

`pedd task DEV-nnn close 1.1` writes `Status: closed`, and refuses while a step is open. The commit of the task carries it.

`pedd check`, `tasks`, fails when:

| Found | Why |
|---|---|
| A closed task with a step open, or without one its rules ask for | A rule written later opens it again. What the base already had is not asked |
| A task of this branch that does not say what it touches, or names what no rule applies to | It would get no steps |
| A stage left behind, as `design` once there are tasks, with a rule of the project open, or never written, for what the tasks touch | It was not kept in mind when it had to be |
| An additional rule proved by a script that `package.json` does not have | It would never run |
| An additional rule with a cell missing, or a step switched off with no reason | Nobody could say whether it was met |
