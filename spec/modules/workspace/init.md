---
title: pedd init
description: Stage 0 · What pedd init installs in each kind of folder, and its requirements with their criteria, slice by slice
owner: Kevin
version: "1.13"
updated: "2026-12-31"
status: draft
---

# `pedd init`

What `init` does, step by step, is the [main flow](prd.md#main-flow); how it writes, [Writing
safely](prd.md#writing-safely); what a project starts with, the [baseline](baseline.md#what-a-project-starts-with).
This document is what `init` installs in each kind of folder, and its requirements.

## What it installs [#what-it-installs]

| The folder | Gets from the [template](baseline.md#the-project-template), each file only if missing | Kept as it is |
|---|---|---|
| **Empty**: a new product | Everything: `spec/`, `workspace.yaml`, `AGENTS.md` and `CLAUDE.md`, the apps and packages, the root's config, the check scripts, the workflow, the pre-push hook that runs CI's checks before a push, with git pointed at it, and `.gitattributes` with text in LF ([`DEC-54`](../../decisions/DEC-54-screen-map-before-prds.md)). The package scope `@project/` becomes the project's | — |
| **A running product**: code, maybe its own docs and agents' instructions | **The spec's part**: `spec/`, `workspace.yaml`, OpenPEDD's block in the agents' instructions, `scripts/check-links.ts`, `check-size.ts` and `lib.ts`, `.github/workflows/pedd.yml`, the pre-push hook `.githooks/pre-push` with git pointed at it, and `.gitattributes` ([`DEC-54`](../../decisions/DEC-54-screen-map-before-prds.md)) | Its root `package.json`, lockfile, workspace config, apps and packages, and its own docs (`docs/`, `openspec/`), unconverted. The monorepo's tooling is a recommended gap ([baseline](baseline.md#what-a-project-starts-with)): the report lists it, with the scripts to add to `package.json` |
| **Already on OpenPEDD**: `workspace.yaml` and its spec there | Nothing | Everything. `doctor` and `update` are what it runs ([main flow](prd.md#main-flow), step 1) |

Which roles it recommends and who it asks for them: [the team](team.md#what-init-asks). Where the
template comes from, and how its version is recorded, is [`DEC-42`](../../decisions/DEC-42-pedd-carries-its-template.md).

## Requirements

The first slice: steps 1, 2 (`mono`), 4, 5, 7, 10 and 11 of the [main flow](prd.md#main-flow), and
[Writing safely](prd.md#writing-safely). The rest is listed in [the next slices](#next-slices).

| ID | Requirement | Reason | Roles | Criteria | Status |
|---|---|---|---|---|---|
| `FR-WSP-01` | When a person runs `pedd init` in a folder, the system shall tell an empty folder, a running product and one already on OpenPEDD apart, and say which it found | Each gets a different install | Team | `AC1` · `AC2` · `AC3` | `draft` |
| `FR-WSP-02` | When the folder holds a workspace (`pnpm-workspace.yaml`, the `workspaces` of npm or Yarn, `turbo.json`), the system shall list its packages as components and ask the person to confirm them | Each component maps the modules it implements ([`ENT-16`](../../foundations/domain/workspace.md)) | Team | `AC1` · `AC2` | `draft` |
| `FR-WSP-03` | When the folder holds several repos and is not one, the system shall say that `split` is not supported yet and stop before writing | `split` is a later slice | Team | `AC1` | `draft` |
| `FR-WSP-04` | The system shall install from the template what the folder lacks, as [What it installs](#what-it-installs) says | A running product keeps its own setup | Team | `AC1` · `AC2` · `AC3` | `draft` |
| `FR-WSP-05` | When it writes `workspace.yaml`, the system shall write the project, the language of the prose, `paths.spec`, the components, and `locales` with `en` first and the others asked for, proposing the prose's language; and give the `Glossary` one column per locale | [`DEC-21`](../../decisions/DEC-21-i18n-from-day-one.md) · [`DEC-33`](../../decisions/DEC-33-names-per-locale.md) | Team | `AC1` | `draft` |
| `FR-WSP-06` | The system shall write OpenPEDD's block between the `<!-- pedd -->` markers of `AGENTS.md`, or of `CLAUDE.md` when only that exists, keeping the rest of the file as it is; with neither, write `AGENTS.md` and a `CLAUDE.md` that reads it | Instructions already written are the team's | Team | `AC1` · `AC2` | `draft` |
| `FR-WSP-07` | The system shall ask what the code does not say (how to run it locally, the test user's variable, the base branch) and write the answers to `workspace.yaml`; of the test user, only the variable's name | Only names reach a file | Team | `AC1` | `draft` |
| `FR-WSP-08` | When `--dry-run` is given, the system shall print each file it would create or change, with the difference, and write nothing | What it touches is seen first | Team | `AC1` | `draft` |
| `FR-WSP-09` | The system shall create only what is missing; the one existing file it changes is the agents' instructions, inside the markers, after a backup in `.pedd/backups/<date>/`, the last five kept | A second run changes nothing | Team | `AC1` · `AC2` | `draft` |
| `FR-WSP-10` | When the repo has uncommitted changes, the system shall warn and ask whether to go on; with `--yes`, stop unless `--allow-dirty` is given | What it writes is reviewed apart | Team | `AC1` | `draft` |
| `FR-WSP-11` | When `--yes` is given, the system shall take the detected values and, for `locales`, `en` and the prose's language; when `--json` is given, print the report as JSON | Without a person at the keyboard ([alternate flows](prd.md#alternate-flows)) | Team | `AC1` | `draft` |
| `FR-WSP-12` | The system shall record in `.pedd/manifest.json` the template's version and every file it wrote, with its hash | `update` tells what changed from it | Team | `AC1` | `draft` |
| `FR-WSP-13` | The system shall end with a report: what it wrote, what it kept, each step it did not run and why, and the next step (`map` when there is code, `specify` otherwise) | [`RULE-22`](../../foundations/rules/cycle.md#rule-22) | Team | `AC1` | `draft` |
| `FR-WSP-19` | The system shall ask which ORM holds the tables (`drizzle`, `prisma` or none), proposing Drizzle on a new product and, on a running one, what its dependencies and its config say; write it with its path as `views.data-model`; and list tables found in SQL with no ORM as a gap, naming [the guide](../../foundations/architecture/drizzle.md) | Always an ORM ([`DEC-68`](../../decisions/DEC-68-domain-and-architecture-items.md)); the tables are read from it ([`DEC-71`](../../decisions/DEC-71-schema-read-from-the-orm.md), [`DEC-72`](../../decisions/DEC-72-prisma-read-from-contract-or-schema.md)) | Team | `AC1` · `AC2` · `AC3` · `AC4` | `draft` |
| `FR-WSP-20` | The system shall end its report with what the product has to define, by part and in order, and the command that says what is missing | What is left is known from the first day ([`DEC-79`](../../decisions/DEC-79-definition-checklist.md)) | Team | `AC1` | `draft` |
| `FR-WSP-21` | The system shall ask, for each optional piece, whether the product needs it, proposing no, and bring those answered yes or named in `--with`; `pedd add <piece>` shall bring the same to a project already on OpenPEDD, changing only what the piece adds, after a backup, and nothing the second time | Only some products need them ([`DEC-82`](../../decisions/DEC-82-events.md)) | Team | `AC1` · `AC2` · `AC3` | `draft` |
| `FR-WSP-22` | The system shall ask which library validates the data that comes in (`zod`, `valibot`, `arktype` or none), proposing Zod, take the proposal with `--yes`, and bring its document, what it adds to the step *Valid data* and `validation` in `workspace.yaml`; `pedd add validation` shall bring the same, with Zod | One rule per kind of datum, for every access point ([`DEC-83`](../../decisions/DEC-83-data-model-and-validation.md)) | Team | `AC1` · `AC2` | `draft` |
| `FR-WSP-23` | When a person runs `pedd update`, the system shall bring OpenPEDD's block in `AGENTS.md`, the line of `CLAUDE.md` that reads it, the checks in CI, its own scripts, the skills where they are installed and `@openpedd/cli` in `package.json` to the version that runs; create the sheets of rules and tables that are missing; keep and show each file of its own that is not as it left it, replacing it only when `--force` names it; and touch neither the rest of the spec nor `workspace.yaml` | A project that stays behind works with old rules, and nobody sees it ([`DEC-85`](../../decisions/DEC-85-pedd-is-a-dependency.md)) | Team | `AC1` · `AC2` · `AC3` · `AC4` | `draft` |
| `FR-WSP-24` | When a person or an agent runs `pedd read <name or ID>`, the system shall print that document of OpenPEDD, or that rule, as the installed version has it, with no network; with no name, the list | What is read on the web may be of another version | Team | `AC1` | `draft` |
| `FR-WSP-25` | While `@openpedd/cli` is among a project's dependencies, `pedd check` shall fail when `AGENTS.md` does not have the block of that version, when `CLAUDE.md` does not read `AGENTS.md`, or when the files of OpenPEDD were left at another version, naming `pedd update` | That OpenPEDD is always used cannot depend on someone asking for it | Team | `AC1` | `draft` |
| `FR-WSP-26` | When `pedd init` or `pedd update` finds no sheet of the questions of the product, the system shall write it with one row per question of [`ARCH-46`](../../foundations/architecture/product-questions.md), and leave one that exists as it is | What is asked of no action is asked by nobody | Team | `AC1` | `draft` |
| `FR-WSP-27` | When a person or an agent runs `pedd questions`, the system shall say which are missing, have no answer or no proof, by what they cost; with `--write`, it shall add those the sheet lacks and keep what is written | A new version asks more | Team | `AC1` | `draft` |
| `FR-WSP-28` | When `pedd check` runs, the system shall warn of each question with no answer, no proof or a known gap; with `questions: required`, it shall fail while one has no answer and a development has its tasks | Nothing is built before they are asked | Team | `AC1` · `AC2` | `draft` |
| `FR-WSP-29` | When `pedd check` compares with another commit, the system shall fail when the product changed and no document of what it does did, unless a task or a commit says why; when a closed task says its definition is up to date and names no document changed; and when a step written or changed has no other path nor why. What was so before is one warning | What is only in the code or in a conversation is lost | Team | `AC1` · `AC2` · `AC3` | `draft` |
| `NFR-WSP-01` | The system shall finish `init` when a tool is missing (git, a package manager), saying what it could not do | A missing tool never stops `init` | — | `AC1` | `draft` |

## Acceptance criteria

| ID | Given | When | Then |
|---|---|---|---|
| `FR-WSP-01.AC1` | An empty folder | `pedd init --yes` | It says *new product*; `pedd check` passes on the result, and the reader reads its spec with no problems |
| `FR-WSP-01.AC2` | A folder with a `package.json` and code | `pedd init --yes` | It says *running product* |
| `FR-WSP-01.AC3` | A folder already on OpenPEDD | `pedd init --yes` | It says so, writes nothing, and reports `doctor` and `update` as not run |
| `FR-WSP-02.AC1` | A pnpm and Turborepo app with `apps/*` and `packages/*` | `pedd init --yes` | Each package is a component of `workspace.yaml`, by its path |
| `FR-WSP-02.AC2` | A repo with npm `workspaces` | `pedd init --yes` | The same, read from `package.json` |
| `FR-WSP-03.AC1` | A folder with two git repos inside and none of its own | `pedd init --yes` | It says `split` is not supported yet, writes nothing, and exits with an error |
| `FR-WSP-04.AC1` | An empty folder, the project `acme` | `pedd init --yes --project acme` | Every template file is there; the packages are `@acme/…` |
| `FR-WSP-04.AC2` | A pnpm and Turborepo app with its own root `package.json` | `pedd init --yes` | Its `package.json`, lockfile and packages are byte for byte the same; the report lists the tooling it lacks |
| `FR-WSP-04.AC3` | A repo whose docs live in `openspec/` | `pedd init --yes` | `openspec/` is byte for byte the same, and `spec/` is new |
| `FR-WSP-05.AC1` | An empty folder | `pedd init --yes --language es` | `workspace.yaml` has `language: es`, `locales: [en, es]` and `paths.spec`; each `Glossary` table with an `en` column has an `es` one |
| `FR-WSP-06.AC1` | A `CLAUDE.md` with its own text | `pedd init --yes` | Its text is unchanged and OpenPEDD's block is between the markers |
| `FR-WSP-06.AC2` | A folder with neither file | `pedd init --yes` | `AGENTS.md` holds the block; `CLAUDE.md` says `@AGENTS.md` |
| `FR-WSP-07.AC1` | The answers `pnpm dev`, `E2E_ADMIN` and `main` | `pedd init` | `run.command`, `run.test_user` and `branches.base` hold them; no value of `E2E_ADMIN` is read |
| `FR-WSP-08.AC1` | A running product | `pedd init --yes --dry-run` | Every file to write is printed with its difference; the folder is byte for byte the same |
| `FR-WSP-09.AC1` | A `CLAUDE.md` with an old block | `pedd init --yes` | The old file is in `.pedd/backups/<date>/CLAUDE.md` |
| `FR-WSP-09.AC2` | A folder `init` already ran on | `pedd init --yes` again | No file changes, byte for byte |
| `FR-WSP-10.AC1` | A git repo with an uncommitted change | `pedd init --yes` | It stops, naming the files; with `--allow-dirty` it goes on |
| `FR-WSP-11.AC1` | An empty folder | `pedd init --yes --json` | The report is JSON: the situation, the files written and kept, the steps not run |
| `FR-WSP-12.AC1` | An empty folder | `pedd init --yes` | `.pedd/manifest.json` has the template's version and each file written with its SHA-256 |
| `FR-WSP-13.AC1` | A running product | `pedd init --yes` | The report names `map` as the next step and lists the steps not run, each with why |
| `FR-WSP-19.AC1` | An empty folder | `pedd init`, taking the proposal; again, answering `none` | `views.data-model` names `packages/db/drizzle`, format `drizzle`; with `none`, nothing is named |
| `FR-WSP-19.AC2` | A monorepo whose `packages/db/drizzle.config.ts` says `out: './migrations'`; another with `prisma/schema.prisma` | `pedd init --yes` | `packages/db/migrations`, format `drizzle`; the schema's path, format `prisma` |
| `FR-WSP-19.AC3` | A running product with `supabase/migrations/` and no ORM | `pedd init --yes` | No schema is named; the report lists the gap and the guide |
| `FR-WSP-19.AC4` | A `prisma.config.ts` whose `contract` is `./src/prisma/contract.prisma`; another whose `schema` is `db/schema.prisma` with its migrations in `db/changes` | `pedd init --yes` | `src/prisma/contract.json`; `db/schema.prisma` with `comments: db/changes`; both format `prisma` |
| `FR-WSP-20.AC1` | An empty folder | `pedd init --yes` | The report lists the 19 items in their four parts, Architecture last, and names `pedd status` |
| `FR-WSP-21.AC1` | An empty folder | `pedd init`, answering yes to events; again, with `--yes` | The first has `events.md`, its three Additional Rules and `events` in `workspace.yaml`; the second has none of them, and its report names `pedd add events` |
| `FR-WSP-21.AC2` | A project on OpenPEDD with Additional Rules of its own | `pedd add events`, twice | Its rules stay and the three are added; each file changed has its backup; the second time nothing changes |
| `FR-WSP-21.AC3` | An empty folder | `pedd init --with nothing-known` | It stops before writing, and names the pieces there are |
| `FR-WSP-22.AC1` | An empty folder | `pedd init --yes`; again, answering `valibot`; again, answering `none` | The first has `validation.md`, its rule and `library: zod`; the second, `library: valibot`; the third has none of them, and its report names `pedd add validation` |
| `FR-WSP-22.AC2` | A project on OpenPEDD with no validator | `pedd add validation`, twice | It has the three; the second time nothing changes |
| `FR-WSP-23.AC1` | A project on OpenPEDD with instructions of its own and no block, no `CLAUDE.md`, and no `pedd` | `pedd update`, twice | Its instructions stay and the block is after them, `CLAUDE.md` reads them, `package.json` has the exact version, the check in CI and the sheets are there; the second time nothing changes |
| `FR-WSP-23.AC2` | A file of OpenPEDD as it left it, another edited by hand, both of an older version | `pedd update`; then with `--force` naming the second | The first is changed with a backup and the second kept, with its difference; then the second is changed too |
| `FR-WSP-23.AC3` | A project with changes that are not committed | `pedd update`; then `--dry-run` | It stops and writes nothing; then it shows what it would write |
| `FR-WSP-23.AC4` | A sheet of rules the project filled | `pedd update` | It is as it was |
| `FR-WSP-24.AC1` | An installed `pedd` | `pedd read sectors`, `pedd read RULE-41`, `pedd read nothing` | The document; only that rule; an error that says how to list them |
| `FR-WSP-25.AC1` | A project after `pedd update`; then with its block changed, `CLAUDE.md` without its line and an older manifest; and one with no `pedd` of its own | `pedd check` | It passes; it fails for each; the last is not looked at |
| `FR-WSP-26.AC1` | An empty folder; and a project with no sheet | `pedd init --yes`; and `pedd update`, twice | Each has a row per question, and the first says `questions: required`; the second time nothing changes |
| `FR-WSP-27.AC1` | A sheet with an answer, one missing, one that does not apply, and a question less | `pedd questions`; then `--write` | It says what is missing first and by its cost; then the question is there and the answers are as they were |
| `FR-WSP-28.AC1` | A sheet whose proofs are a file that is there, one that is not, a day of last week, one of last year, and none | `pedd check --only questions` | The file that is not there, the day of last year and the one with none are said; nothing fails |
| `FR-WSP-28.AC2` | `questions: required` and a question with no answer; then with a development that has its `tasks.md`; then without that line | `pedd check --only questions` | It warns; it fails, naming the development; it warns |
| `FR-WSP-29.AC1` | A branch that changes a screen; then only its test; then the screen and its PRD; then the screen and a commit that says `Definition: as it was, <why>` | `pedd check --only written --against main` | It fails, naming the screen; it passes the other three |
| `FR-WSP-29.AC2` | A flow of two steps and no other way, on the base; then a third step added; then its exception; then, of another, *No other path from step 4: why* | The same | A warning; it fails for the third step only; it passes; it passes |
| `FR-WSP-29.AC3` | A closed task whose definition is up to date with *the Help*, with a requirement no changed document has, and with one it has | The same | It fails; it fails; it passes |
| `NFR-WSP-01.AC1` | A folder that is not a git repo | `pedd init --yes` | It finishes; the report says the uncommitted check did not run |

## The next slices [#next-slices]

Each is a change of its own: creating or connecting the repos (step 3) and `split`; the stack in
`.pedd/stack.json` (step 6, with the Stack Analyser, [`DEC-63`](../../decisions/DEC-63-technical-defaults.md)); the tools of each stage (step 8); the
skills, judges and MCP (step 9); detecting Nx; and `doctor` and `adopt`.
