---
title: "DEV-079 · The steps of a task: definition"
description: The request — each task is created with what always has to be done, and with the rules the project decided for itself
owner: Kevin
version: "0.1"
updated: "2026-12-27"
status: draft
origin: review
---

# DEV-079 · The steps of a task

**Scope:** the reader, `pedd task`, `pedd status`, `pedd check`, the template, `architect` and `build`. **Track:** `full`, on `feat/task-checklist`.

## What was asked

Kevin, 2026-12-27, asking whether anything checks that the catalog is up to date: *"estaria bueno que en el framework te cree la tarea con
esos checklist que siempre hay que hacer entonces sabemos cual es el paso siguiente"*. Then, of what is decided in the architecture,
*"optimistic update, skeletons, lazy loading y demas cosas"*: a part of *"reglas adicionales que el framework al crear este checklist las
suma. pero no son propias del framework sino q son propias de la definicion de ese proyecto"*.

And of those rules: *"no solo que se aplique a, sino en que parte del proceso es que se aplica, de manera que cuando el framework lo haga
siempre los tome en consideracion"*, with their folders and how their script is called.

## Items

| Item | State | Answer |
|---|---|---|
| Processes | answered | The cycle keeps its stages; each starts with what the project asks of it, and `build` goes step by step |
| Glossary | answered | *Additional Rules*, *step of a task* |
| Rules | not applicable | The steps cite the rules that exist; none is new |
| PRD | answered | [`build`](../../modules/build/prd.md), [`architect`](../../modules/architect/prd.md), [`verify`](../../modules/verify/prd.md), [`trace`](../../modules/trace/prd.md) |
| System Structure | answered | The reader computes the steps; `pedd` writes, runs and checks them ([`ARCH-38`](../../foundations/architecture/task-steps.md)) |

## Decisions

[`DEC-81`](../../decisions/DEC-81-task-steps.md), after [`MKT-47`](../../foundations/market/task-checklists.md).
