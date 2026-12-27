---
title: Task checklists
description: MKT-47 · How tools attach a project's own rules to each task, whether they depend on what it touches, and who checks them. Surveyed 2026-12-27
owner: Kevin
version: "1.0"
updated: "2026-12-27"
---

# MKT-47 · Task checklists

Surveyed on 2026-12-27 for [`DEC-81`](../../decisions/DEC-81-task-steps.md), in each project's own pages. Their issues were not read, nor
BMAD's current agent: its row comes from a search over its version 4.

| Tool | Source | How a project's rules reach a task | Depends on what it touches | Checked by |
|---|---|---|---|---|
| Spec Kit | [`commands/tasks.md`](https://github.com/github/spec-kit/blob/main/templates/commands/tasks.md) | Its constitution is read once, when the tasks are written; no task carries its rules | No | The agent ticks its own boxes |
| OpenSpec | [`customization.md`](https://github.com/Fission-AI/OpenSpec/blob/main/docs/customization.md) | `config.yaml` has `rules` per document: those of `tasks` are added to the framework's, never in their place | By document, not by task | Nobody: its page says they are no enforceable check |
| Kiro | [Steering](https://kiro.dev/docs/steering/) | Files of rules read into the agent's context | **Yes**: by the path of the file open | Not found |
| GitHub Copilot | [Instructions](https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions) | A file for the repository, and others by path | **Yes**: `applyTo`, by path | Not found |
| Agent OS | [Inject standards](https://buildermethods.com/agent-os/inject-standards) | Two to five standards suggested when work starts | By the conversation | Not found |
| BMAD 4 | [`story-dod-checklist.md`](https://unpkg.com/bmad-method@4.35.0/bmad-core/checklists/story-dod-checklist.md) | One definition of done for every story; each item done, not done or not applicable, with a comment | No | The agent, on itself |
| Fitness functions | [Thoughtworks](https://www.thoughtworks.com/insights/articles/fitness-function-driven-development) | A rule of the architecture written as a test | — | **The pipeline** |

## What it shows

| Finding | From |
|---|---|
| A project's rules are added to the framework's, and say so | OpenSpec |
| Only what applies is read: a rule says what it applies to | Kiro, Copilot |
| Not applicable is an answer, with its reason | BMAD |
| A rule that can be a command is one; the rest is said by whoever did it | Fitness functions |
| None joins the four, nor refuses to close a task with a rule unmet | All |
