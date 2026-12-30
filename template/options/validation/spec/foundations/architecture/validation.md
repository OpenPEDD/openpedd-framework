---
title: Validation
description: The kinds of datum of this product, the schema of each and what it refuses
owner: <owner>
version: "1.0"
updated: "2026-12-30"
source: spec/foundations/architecture/validation.md@1.1
---

Every datum that comes in, from the UI, the API or the MCP, is of one of these kinds, and is validated in the server by its schema
([`ARCH-41`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/validation.md)). The library is `validation` in `workspace.yaml`.

**Empty.** Write the schema of each kind this product uses, and take out those it does not.

| Kind | Schema | Least and most | How a person writes it |
|---|---|---|---|
| Short text | | | |
| Long text | | | |
| Whole number, quantity | | | |
| Money | | | |
| Percentage | | | |
| Date | | | |
| Phone | | | |
| Mail | | | |
| Document of a person or a company | | | |
| Choice from a list | | | |
| File | | | |
