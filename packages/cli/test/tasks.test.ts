// `pedd task`, and what `pedd status` and `pedd check` say of the tasks of a development (ARCH-38).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { main } from '../dist/cli.js';
import { repo, sh, write } from './helpers.ts';

const fm = (title: string) => `---\ntitle: ${title}\ndescription: d\nowner: K\nversion: "1.0"\nupdated: "2026-12-27"\n---\n\n`;
const TASKS = 'spec/changes/DEV-001/tasks.md';
const RULES = 'spec/foundations/architecture/rules.md';
const rules = (command: string) =>
  `${fm('Architecture Rules')}## Additional Rules\n\n| Rule | Applies to | The task leaves | Proved by | Decided in |\n|---|---|---|---|---|\n| Lazy loading | screen | What is far loads later | \`${command}\` | ADR-07 |\n`;
const OK = 'pnpm perf';
const scripts = JSON.stringify({ scripts: { perf: 'node -e 0', broken: 'node -e "console.log(123456); process.exit(3)"' } });
const FILES = {
  'package.json': scripts,
  [RULES]: rules(OK),
  'spec/changes/DEV-001/definition.md': `${fm('DEV-001')}| Item | State | Answer |\n|---|---|---|\n| Goal | answered | Sell more |\n`,
  [TASKS]: '# DEV-001 · Tasks\n\n## 1.1 · Filters\n\nCovers: FR-BIL-03\nTouches: screen\n\n## 1.2 · Export\n\nTouches: none\nBlocked by: 1.1\n',
};
async function run(cwd: string, ...args: string[]) {
  const out: string[] = [];
  const code = await main(args, { cwd, out: (l) => out.push(l), err: (l) => out.push(l) });
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the colors of the terminal
  return { code, out: out.join('\n').replace(/\x1b\[\d+m/g, '') };
}
const read = (work: string) => readFileSync(join(work, TASKS), 'utf8');
const settle = (work: string) => write(work, { [TASKS]: read(work).replace(/\| missing \| \|/g, '| done | seen |') });

test('pedd task steps, prove and close: from what a task touches to a task closed with nothing open', async () => {
  const { work } = repo(FILES);
  let r = await run(work, 'task', 'DEV-001', 'steps');
  assert.equal(r.code, 0);
  assert.match(r.out, /\+ 1\.1: Tests, Catalog pieces, .*Lazy loading/);
  r = await run(work, 'status', 'DEV-001');
  assert.match(r.out, /✓ DEV-001 · definition: 1 of 1 items settled\nDEV-001 · 0 of 2 tasks closed · 1 rule\(s\) of this project/);
  assert.match(r.out, /1\.2 Export · 0 of 3 steps · waits for 1\.1/);
  assert.match(r.out, /Next: Tests · The task's locked tests pass\n {2}Proved by: The tests, green\n {2}OpenPEDD \(ARCH-10\)/);
  assert.equal(JSON.parse((await run(work, 'status', 'DEV-001', '--json')).out).tasks.next.step.name, 'Tests');

  assert.match((await run(work, 'task', 'DEV-001', 'prove', '1.1')).out, /✓ Lazy loading/);
  assert.match(read(work), /\| Lazy loading \| done \| `pnpm perf` passed on [0-9a-f]+ \|/);
  r = await run(work, 'task', 'DEV-001', 'close', '1.1');
  assert.equal(r.code, 1);
  assert.match(r.out, /1\.1 stays open: 9 step\(s\) left\n {2}Tests/);
  settle(work);
  assert.equal((await run(work, 'task', 'DEV-001', 'close', '1.1')).code, 0);
  assert.match((await run(work, 'status', 'DEV-001')).out, /1 of 2 tasks closed[\s\S]*No step is open\. Next: pedd task DEV-001 close 1\.2/);
  await run(work, 'task', 'DEV-001', 'close', '1.2');
  assert.match((await run(work, 'status', 'DEV-001')).out, /Every task is closed/);
  assert.equal((await run(work, 'check', '--only', 'tasks')).code, 0);
});

test('pedd task prove: a command that fails leaves its step open, and says why', async () => {
  const { work } = repo({ ...FILES, [RULES]: rules('pnpm broken') });
  const r = await run(work, 'task', 'DEV-001', 'prove', '1.1');
  assert.equal(r.code, 1);
  assert.match(r.out, /123456[\s\S]*✗ Lazy loading/);
  assert.match(read(work), /\| Lazy loading \| missing \| \|/);
  // The spec is text: only what package.json already names is run.
  for (const command of ['node -e 0', 'pnpm perf && echo x', 'pnpm install']) {
    write(work, { [RULES]: rules(command) });
    const no = await run(work, 'task', 'DEV-001', 'prove', '1.1');
    assert.equal(no.code, 1, command);
    assert.match(no.out, /not run: it is no script of package\.json/, command);
  }
});

test('pedd task: a task that says nothing of what it touches, or something unknown, is refused', async () => {
  const { work } = repo({ ...FILES, [TASKS]: '## 1.1 · A\n\nTouches: moon\n' });
  assert.match((await run(work, 'task', 'DEV-001', 'steps')).out, /1\.1 touches moon, which no rule applies to/);
  write(work, { [TASKS]: '## 1.1 · A\n' });
  assert.match((await run(work, 'task', 'DEV-001', 'steps')).out, /does not say what it touches/);
  for (const args of [['DEV-001'], ['DEV-001', 'close'], ['DEV-001', 'steps', '1.1'], ['DEV-002', 'steps']])
    assert.equal((await run(work, 'task', ...args)).code, 2, args.join(' '));
});

test('pedd check tasks: closed by hand with a step open fails; what the base already had is not asked for new rules', async () => {
  const closed = '## 1.1 · A\n\nTouches: screen\nStatus: closed\n\n| Step | State | Proof |\n|---|---|---|\n| Tests | done | green |\n';
  const { work } = repo({ [RULES]: rules(OK), [TASKS]: closed });
  assert.equal((await run(work, 'check', '--only', 'tasks')).code, 0);
  write(work, { 'spec/changes/DEV-002/tasks.md': `${closed}| Texts | done | |\n` });
  const r = await run(work, 'check', '--only', 'tasks');
  assert.equal(r.code, 1);
  assert.match(r.out, /DEV-002\/tasks\.md:9: 1\.1: closed, and "Texts" is done, with nothing written/);
  assert.match(r.out, /1\.1: closed without .*"Lazy loading".*: pedd task DEV-002 steps/);
  assert.doesNotMatch(r.out, /DEV-001/);
  write(work, { [RULES]: rules(OK).replace('screen', '') });
  assert.match((await run(work, 'check', '--only', 'tasks')).out, /rules\.md:13: "Lazy loading" does not say `Applies to`/);
  assert.ok(sh(work, 'status', '--short'));
});

test("ARCH-38's table is the reader's, row by row", async () => {
  const { TASK_RULES } = await import('@openpedd/reader');
  const { readDoc, clean, sectionTables } = await import('@openpedd/reader/markdown');
  const doc = readDoc(
    '',
    readFileSync(new URL('../../../spec/foundations/architecture/task-steps.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n'),
  );
  const rows = sectionTables(doc, doc.headings.find((h) => h.anchor === 'ours')!)[0].rows.map((r) => r.cells.map(clean));
  assert.deepEqual(
    rows,
    TASK_RULES.map((r) => [r.name, r.appliesTo.join(', '), r.asks, r.provedBy, r.from]),
  );
});
