---
title: Events
description: How what happens in this product is emitted, and what this project decided about it
owner: <owner>
version: "1.1"
updated: "2026-12-29"
source: spec/foundations/architecture/events.md@2.0
---

What happens, and what each thing causes, is written in each module: `modules/<module>/events.md`, in the form of
[`ARCH-39`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/events.md#the-list). `pedd events` lists them all, with
those the code does not emit yet.

**Empty.** Nothing is decided yet.

| To decide | Answer |
|---|---|
| Where an event is kept, and for how long | |
| Who sends what is in the outbox, how often, and after how many tries it stops, and who is told | |
| What a person may turn off, and what always reaches them | |
| When the daily digest goes out, and in which time zone | |
| Which services emit something, and how each is checked | |
