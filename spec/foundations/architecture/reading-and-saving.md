---
title: Reading and saving
description: ARCH-43 · How a query arrives whole whatever there is, and how a change is saved whole, once, and touching only what was asked
owner: Kevin
version: "1.2"
updated: "2026-12-31"
---

# ARCH-43 · Reading and saving

Two of the [sectors](sectors.md) of a product. Sources in [`MKT-50`](../market/sectors-and-checks.md).

## Reading [#reading]

| Rule | Why |
|---|---|
| **Each query asks for one thing.** Who the person is and what they may do go in their own, apart from what the screen shows | One that is cut or fails does not take the others with it |
| **It arrives whole or it is an error.** What is read in parts says so, and how many there are | A part taken for the whole gives a wrong total that nobody doubts |
| **The database adds, counts and filters**, never the screen over what it has | The screen may not have it all |
| **A total and its list come from the same condition** | They say different things otherwise |
| **The limits of each tool in the way are known, and written**: rows per answer, parameters per query, time | They are met one day, in production |
| **A list of things to look for goes as one value**, not as one parameter each | It stops working at the limit |
| **A list is not compared with itself**, nor asked once per row | It is quick with twenty and does not open with thousands |
| **What is kept to answer sooner says when it stops being true**, and is read again after a change | An old figure looks like a new one |
| **It answers in its time with thousands** ([General Requirements](items/general-requirements.md#the-defaults)) | A screen that takes a minute is a screen that does not open |

## Saving [#saving]

| Rule | Why |
|---|---|
| **One operation, one transaction**: all of it is saved or none | Half a sale is worse than none |
| **It changes only what was asked.** What did not come is left as it was; emptying is said on purpose | Saving a name erases a phone |
| **It carries the version it read, and one that is old is refused** ([`RULE-41`](../rules/interaction.md#rule-41)) | Two people at once, and the first is lost in silence |
| **What several add to or take from is sent as the difference**, and the database does the sum | *Three less* is right whoever else is taking; *seven left* is not |
| **What is limited is taken under a lock**: of its row, or of whoever it is counted for when the limit is a sum, before adding up. A transaction alone does not do it | The last one is sold twice; two orders fit in the credit one by one, and not together |
| **It carries a key of its own, born with the form and saved with the change, so sent twice it is done once** | A double press, or an answer that was lost |
| **Nothing is sent again by itself without that key**: what a library does alone with no signal is looked at, and turned off | It comes back an hour later, and it is another sale |
| **The screen has three ends**: saved, refused, and *we could not confirm it*, which tries again with the same key | They load it again to be sure |
| **What goes out (a mail, a charge) leaves after it is saved**, from an outbox | It was sent, and there is nothing saved |
| **What it carries is named by its ID, never by its name.** A file promised and missing stops it | Two receipts are called the same, and one gets the other's |
| **What enters a closed period is checked, not only what was there**, under the lock that closes it | The month the accountant has changes later |
| **Going back restores what was applied then**, not what it would be today. The browser says only which change to undo; the server knows how it was | The rate changed since; and what the browser says can be changed |
| **The server decides what it can work out**: an amount, a state, whose it is, the time | What the browser sends can be changed |
| **Money is exact, with its currency and one rule to round** | Cents that do not add up |
| **The day is that of the business's time zone**, given as an input | At nine at night it is already tomorrow for the server |

## What is checked

| Found | By |
|---|---|
| A read over the limit of a tool in the way that is not whole and does not fail | A test with more rows than that limit |
| A total that is not that of its list | The same test |
| A change done twice, over another's, or by half | A test of each: twice in a row, two at once, cut in the middle |
| Doing and going back that does not leave it as it was | A test that compares the rows, before and after |
| A total added on the screen, a query without a limit that says nothing | `verify`, with the [data lens](review-lenses.md#the-default-items); a lint rule where the project can write one |
