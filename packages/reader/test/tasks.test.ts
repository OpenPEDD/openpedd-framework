import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addSteps, closeTask, readTaskRules, readTasks, TASK_KINDS, TASK_RULES, writeStep } from '../dist/index.js';

const RULES = `---
title: Architecture Rules
---

## Additional Rules

| Rule | Applies to | The task leaves | Proved by | Decided in |
|---|---|---|---|---|
| Lazy loading | screen | What is below the first view loads when it is near | \`pnpm perf\` | ADR-07 |
| Voided, never deleted | money | A deleted movement stays in sight, voided | A test | [RULE-12](../rules/money.md) |
| Story per state | | | \`pnpm stories\` | |

## Steps switched off

| Step | Why |
|---|---|
| Phone | Used only on the shop's fixed screens |
`;
const doc = (...tasks: string[]) => `# DEV-001 · Tasks\n\n${tasks.join('\n\n')}\n`;
const names = (text: string, rules = readTaskRules('')) => readTasks(text, rules)!.tasks[0].steps.map((s) => s.name);

test('every default step applies to something a task can touch, and says how it is proved (ARCH-38)', () => {
  for (const r of TASK_RULES) {
    assert.ok(
      r.appliesTo.every((k) => k === 'every' || k in TASK_KINDS),
      r.name,
    );
    assert.ok(r.asks && r.provedBy && r.from, r.name);
  }
  assert.equal(new Set(TASK_RULES.map((r) => r.name)).size, TASK_RULES.length);
});

test("readTaskRules: the project's own are added, one of ours is changed, one is switched off", () => {
  const { rules, off, problems } = readTaskRules(RULES);
  const of = (n: string) => rules.find((r) => r.name === n);
  assert.deepEqual(problems, []);
  assert.deepEqual([of('Lazy loading')!.origin, of('Lazy loading')!.command, of('Lazy loading')!.from], ['project', 'pnpm perf', 'ADR-07']);
  assert.equal(of('Voided, never deleted')!.from, 'RULE-12');
  assert.equal(of('Voided, never deleted')!.command, null, 'words are no command');
  const story = of('Story per state')!;
  assert.deepEqual([story.origin, story.command, story.appliesTo], ['OpenPEDD', 'pnpm stories', ['screen']]);
  assert.equal(of('Phone'), undefined);
  assert.equal(off[0].name, 'Phone');
  assert.deepEqual(
    rules.slice(-4).map((r) => r.name),
    ['Lazy loading', 'Voided, never deleted', 'Project checks', 'Definition up to date'],
  );
  assert.equal(TASK_RULES.find((r) => r.name === 'Story per state')!.command, null, 'the defaults are not touched');
});

test('readTaskRules: a rule with a cell missing, or a step switched off with no reason, is a problem', () => {
  const said = readTaskRules(
    '## Additional Rules\n\n| Rule | Applies to | The task leaves | Proved by |\n|---|---|---|---|\n| Cache | screen | | |\n| Cache | screen | x | y |\n\n## Steps switched off\n\n| Step | Why |\n|---|---|\n| Phone | |\n| Nope | x |\n',
  );
  assert.deepEqual(
    said.problems.map((p) => p.message),
    [
      '"Cache" does not say `The task leaves`, `Proved by`',
      '"Cache" is written twice',
      '"Phone" is switched off with no reason: it still applies',
      '"Nope" is no step: nothing to switch off',
    ],
  );
  assert.ok(said.rules.some((r) => r.name === 'Phone'));
});

test('addSteps: a task gets the steps of what it touches, once, and keeps what is written', () => {
  const rules = readTaskRules(RULES);
  const text = addSteps(doc('## 1.1 · Filters\n\nCovers: FR-BIL-03\nTouches: screen, money', '## 1.2 · Clean up\n\nTouches: none'), rules);
  const [a, b] = readTasks(text, rules)!.tasks;
  const has = a.steps.map((s) => s.name);
  for (const n of ['Tests', 'Every state', 'Lazy loading', 'Voided, never deleted', 'Definition up to date']) assert.ok(has.includes(n), n);
  for (const n of ['Migration', 'Phone', 'Answer of each change']) assert.ok(!has.includes(n), n);
  assert.deepEqual([a.lacks, a.unknown], [[], []]);
  assert.deepEqual(
    b.steps.map((s) => s.name),
    ['Tests', 'Project checks', 'Definition up to date'],
  );
  assert.equal(addSteps(text, rules), text);
  assert.equal(addSteps(text.replace(/\n/g, '\r\n'), rules), text.replace(/\n/g, '\r\n'));
  const own = addSteps(doc('## 1.1 · X\n\nTouches: none\n\n| Step | State | Proof |\n|---|---|---|\n| Ask Ana | done | She said yes |'));
  assert.deepEqual(names(own), ['Ask Ana', 'Tests', 'Project checks', 'Definition up to date']);
  assert.equal(readTasks(own)!.tasks[0].steps[0].settled, true);
});

test('a step is settled only with its proof or its reason; a rule nobody knows is said', () => {
  const t = readTasks(
    doc(
      '## 1.1 · X\n\nTouches: screen, moon\n\n| Step | State | Proof |\n|---|---|---|\n| Tests | done | |\n| Phone | not applicable | — |\n| Texts | done | 0 keys missing |',
    ),
  )!.tasks[0];
  assert.deepEqual(
    t.steps.map((s) => s.settled),
    [false, false, true],
  );
  assert.deepEqual(t.unknown, ['moon']);
  assert.equal(readTasks('# Nothing\n'), null);
});

test('the next task is the first open one that waits for none; closing it opens the next', () => {
  let text = addSteps(doc('## 1.1 · A\n\nTouches: none\nBlocked by: 1.2', '## 1.2 · B\n\nTouches: none'));
  assert.equal(readTasks(text)!.next!.task.id, '1.2');
  assert.equal(readTasks(text)!.next!.step!.name, 'Tests');
  text = writeStep(text, '1.2', 'Tests', 'done', 'a | b');
  assert.equal(readTasks(text)!.tasks[1].steps[0].proof, 'a | b');
  assert.equal(readTasks(text)!.next!.step!.name, 'Project checks');
  text = closeTask(text, '1.2');
  assert.match(text, /Touches: none\nStatus: closed\n\n\| Step/);
  assert.equal(readTasks(text)!.next!.task.id, '1.1');
});

test('a rule written later opens again the closed task it applies to', () => {
  const text = closeTask(addSteps(doc('## 1.1 · A\n\nTouches: money, screen'), readTaskRules(RULES.replace(/^\| Lazy.*\n/m, ''))), '1.1');
  const rules = readTaskRules(RULES);
  assert.deepEqual(
    readTasks(text, rules)!.tasks[0].lacks.map((r) => r.name),
    ['Lazy loading'],
  );
  const again = readTasks(addSteps(text, rules), rules)!.tasks[0];
  assert.deepEqual([again.closed, again.lacks.length], [false, 0]);
});
