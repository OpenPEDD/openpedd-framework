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
const rules = (command: string, stage = 'build') =>
  `${fm('Architecture Rules')}## Additional Rules\n\n| Rule | Stage | Applies to | Leaves | Proved by | Decided in |\n|---|---|---|---|---|---|\n| [Lazy loading](rules/lazy-loading.md) | ${stage} | screen | What is far loads later | \`${command}\` | ADR-07 |\n`;
const OK = 'pnpm perf';
const scripts = JSON.stringify({ scripts: { perf: 'node -e 0', broken: 'node -e "console.log(123456); process.exit(3)"', where: 'node where.cjs' } });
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
  assert.match(r.out, /\+ 1\.1: Written first, Tests, Catalog pieces, .*Lazy loading/);
  r = await run(work, 'status', 'DEV-001');
  assert.match(r.out, /✓ DEV-001 · definition: 1 of 1 items settled\nDEV-001 · 0 of 2 tasks closed · 1 rule\(s\) of this project/);
  assert.match(r.out, /1\.2 Export · 0 of 3 steps · waits for 1\.1/);
  assert.match(r.out, /Next: Written first · Before its code: .*\n {2}Proved by: The PRD and its flow.*\n {2}OpenPEDD \(DEC-87\)/);
  assert.equal(JSON.parse((await run(work, 'status', 'DEV-001', '--json')).out).tasks.next.step.name, 'Written first');

  assert.match((await run(work, 'task', 'DEV-001', 'prove', '1.1')).out, /✓ Lazy loading/);
  assert.match(read(work), /\| Lazy loading \| done \| `pnpm perf` passed on [0-9a-f]+ \|/);
  r = await run(work, 'task', 'DEV-001', 'close', '1.1');
  assert.equal(r.code, 1);
  assert.match(r.out, /1\.1 stays open: 11 step\(s\) left\n {2}Written first/);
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
  const { work } = repo({ 'package.json': scripts, [RULES]: rules(OK), [TASKS]: closed });
  assert.equal((await run(work, 'check', '--only', 'tasks')).code, 0);
  write(work, { 'spec/changes/DEV-002/tasks.md': `${closed}| Texts | done | |\n` });
  const r = await run(work, 'check', '--only', 'tasks');
  assert.equal(r.code, 1);
  assert.match(r.out, /DEV-002\/tasks\.md:9: 1\.1: closed, and "Texts" is done, with nothing written/);
  assert.match(r.out, /1\.1: closed without .*"Lazy loading".*: pedd task DEV-002 steps/);
  assert.doesNotMatch(r.out, /DEV-001/);
  write(work, { [RULES]: rules(OK).replace('| screen |', '| |') });
  assert.match((await run(work, 'check', '--only', 'tasks')).out, /rules\.md:13: "Lazy loading" does not say `Applies to`/);
  assert.ok(sh(work, 'status', '--short'));
});

test('pedd rules: a stage reads what the project asks of it, and a script knows what it is run for', async () => {
  const where = "if (process.env.PEDD_CHANGE + process.env.PEDD_STAGE !== 'DEV-001design') process.exit(1);";
  const { work } = repo({ ...FILES, 'where.cjs': where, [RULES]: rules('pnpm where', 'design'), [TASKS]: '# Nothing yet\n' });
  let r = await run(work, 'rules');
  assert.equal(r.code, 0);
  assert.match(
    r.out,
    /design · 1 rule\(s\) of this project\n {2}Lazy loading · screen\n {6}What is far loads later\n {6}Proved by: pnpm where · decided in ADR-07/,
  );
  assert.match(r.out, /Read spec\/foundations\/architecture\/rules\/lazy-loading\.md/);
  assert.match((await run(work, 'rules', 'verify')).out, /no rule for it/);
  assert.equal(JSON.parse((await run(work, 'rules', 'design', '--json')).out)[0].name, 'Lazy loading');
  assert.match((await run(work, 'rules', 'design', 'DEV-001')).out, /say what DEV-001 touches/);
  for (const args of [['cook'], ['design', 'DEV-001', '--touches', 'moon'], ['--prove']])
    assert.equal((await run(work, 'rules', ...args)).code, 2, args.join(' '));
  r = await run(work, 'rules', 'design', 'DEV-001', '--touches', 'screen');
  assert.match(r.out, /design: 0 of 1 settled, in spec\/changes\/DEV-001\/stages\.md/);
  assert.match((await run(work, 'status', 'DEV-001')).out, /! design: Lazy loading · a rule of this project still open/);
  assert.equal((await run(work, 'rules', 'design', 'DEV-001', '--prove')).code, 0);
  assert.match(readFileSync(join(work, 'spec/changes/DEV-001/stages.md'), 'utf8'), /\| Lazy loading \| done \| `pnpm where` passed on [0-9a-f]+ \|/);
});

test('pedd check tasks: a stage left behind with a rule of the project open, or never read, fails', async () => {
  const { work } = repo({ 'package.json': scripts, [RULES]: rules(OK, 'design') });
  const check = () => run(work, 'check', '--only', 'tasks');
  write(work, { 'spec/changes/DEV-001/stages.md': '# DEV-001 · Stages\n\n## design\n\nTouches: none\n' });
  assert.equal((await check()).code, 0, 'design is still going');
  write(work, { [TASKS]: '## 1.1 · A\n\nTouches: screen\n' });
  assert.match((await check()).out, /stages\.md:3: design is behind, and "Lazy loading" is not settled: pedd rules design DEV-001/);
  await run(work, 'rules', 'design', 'DEV-001');
  assert.match(readFileSync(join(work, 'spec/changes/DEV-001/stages.md'), 'utf8'), /Touches: screen/, 'what its tasks touch is added');
  assert.equal((await check()).code, 1);
  await run(work, 'rules', 'design', 'DEV-001', '--prove');
  assert.equal((await check()).code, 0);
  write(work, { [RULES]: rules('pnpm gone', 'design') });
  assert.match((await check()).out, /"Lazy loading" is proved by `pnpm gone`, which is no script of package\.json/);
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
