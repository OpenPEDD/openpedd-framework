---
title: Architecture Rules
description: How this project is built, and the rules each of its tasks keeps
owner: <owner>
version: "1.0"
updated: "2026-12-27"
source: spec/foundations/architecture/task-steps.md@1.0
---

Layers, conventions and patterns, why each exists, and what must not be touched
([`ENT-02`](https://github.com/openpedd/openpedd/blob/main/spec/foundations/domain/foundation.md)).

**Empty.** No convention of its own is written yet.

## Additional Rules

What this project decided every task must keep, besides OpenPEDD's own steps
([`ARCH-38`](https://github.com/openpedd/openpedd/blob/main/spec/foundations/architecture/task-steps.md)). `pedd task DEV-nnn steps` adds each one to the
tasks that touch what it applies to: `every`, `screen`, `write`, `action`, `data`, `service`, `job`, or a word of your own.
A script of `package.json` alone in *Proved by*, as `pnpm stories`, is run by `pedd task DEV-nnn prove`.

| Rule | Applies to | The task leaves | Proved by | Decided in |
|---|---|---|---|---|

## Steps switched off

| Step | Why |
|---|---|
