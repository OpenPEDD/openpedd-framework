---
title: "DEC-85 · OpenPEDD is a dependency of each project, and a project behind it fails its check"
description: How the rules reach every project, at which version, and what keeps a project from being left behind
owner: Kevin
version: "1.0"
updated: "2026-12-30"
---

# DEC-85 · OpenPEDD is a dependency of each project, and a project behind it fails its check

**Date:** 2026-12-30 · Extends [`DEC-42`](DEC-42-pedd-carries-its-template.md) from the template to the rules and the skills; changes [`DEC-63`](DEC-63-technical-defaults.md) (9): npm no longer waits for the MVP · Decided by Kevin

Each project had the OpenPEDD of the day it began: one with old instructions, one with links to a repository that is now another, one whose agents were never told of it. Nothing said so.

| Decided | Why |
|---|---|
| **`@openpedd/cli` is a dependency, at an exact version**; CI runs that one | One number says which rules a project follows |
| **The package carries the rules, the skills and the template**, and `pedd read` says each rule | An agent reads those of its version, with no network |
| **`pedd update` brings the files that live in the project** ([`FR-WSP-23`](../modules/workspace/init.md)) | A dependency cannot change them alone |
| **`pedd check` fails when `AGENTS.md`, `CLAUDE.md` or those files are of another version** ([`FR-WSP-25`](../modules/workspace/init.md)) | OpenPEDD is always used, and nobody has to ask for it |
| **What a project owed before is said, and only what a change adds fails**: criteria with no test, locked tests that are another | A project that begins to be checked would have every pull request red |
| **A new version arrives by Dependabot, in a pull request** | A person sees it; it goes red until `pedd update` runs in it |

| Option | Discarded, and why |
|---|---|
| The latest version, always, with no number | Rules would change in the middle of a development |
| A job that updates and merges alone | What changes how a project is built is seen by a person |
| The rules copied into each project | They would be edited there, and drift |
