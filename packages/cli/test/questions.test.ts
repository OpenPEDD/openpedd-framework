// The questions of the product: the sheet, `pedd questions` and the check `questions` (ARCH-46, DEC-86, FR-WSP-26 to FR-WSP-28).
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { main } from '../dist/cli.js';
import { init } from '../dist/init.js';
import { questions, readSheet, SHEET } from '../dist/questions.js';
import { update } from '../dist/update.js';
import { repo, write } from './helpers.ts';

// Named, since init.test.ts packs a copy into the package while it runs.
const TEMPLATE = join(import.meta.dirname, '../../../template');
const LIST = questions(join(import.meta.dirname, '../../../spec/foundations'));
const DOC = `spec/${SHEET}`;
const text = (dir: string, p: string) => readFileSync(join(dir, p), 'utf8');
const run = async (cwd: string, args: string[]) => {
  const out: string[] = [];
  const code = await main(args, { cwd, out: (l) => out.push(l), err: (l) => out.push(l) });
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the colors of the terminal
  return { code, out: out.join('\n').replace(/\x1b\[\d+m/g, '') };
};
const check = (cwd: string) => run(cwd, ['check', '--only', 'questions']);
/** A sheet where everything is settled but what is given, by key; null leaves the question out. */
const sheet = (said: Record<string, [string, string] | null> = {}) =>
  `---\ntitle: Questions\ndescription: d\nowner: K\nversion: "1.0"\nupdated: "2026-12-31"\n---\n\n| Key | Question | Answer | Proof |\n|---|---|---|---|\n${LIST.filter(
    (q) => said[q.key] !== null,
  )
    .map((q) => `| \`${q.key}\` | ${q.asks} | ${(said[q.key] ?? ['does not apply: a test', '']).join(' | ')} |`)
    .join('\n')}\n`;
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);

test('each of the eight what-ifs asks something of the product, and the sheet of the template is that list', () => {
  assert.deepEqual([...new Set(LIST.map((q) => q.whatIf))], [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.equal(new Set(LIST.map((q) => q.key)).size, LIST.length);
  for (const q of LIST) assert.ok(q.asks && q.seenIn && /^(specify|architect)$/.test(q.askedIn) && /^(data|money|access|stop)$/.test(q.costs), q.key);
  const { rows, own } = readSheet(TEMPLATE, 'spec', text(TEMPLATE, DOC), LIST);
  assert.deepEqual(own, []);
  assert.ok(
    rows!.every((r) => r.why === 'it has no answer'),
    'every row is there, and empty',
  );
  for (const q of LIST) assert.ok(text(TEMPLATE, DOC).includes(`| \`${q.key}\` | ${q.asks} |`), q.key);
});

test('FR-WSP-26.AC1: a new project and one that updates get the sheet, and only once', async () => {
  const fresh = mkdtempSync(join(tmpdir(), 'pedd-questions-'));
  await init({ root: fresh, yes: true, template: TEMPLATE }, async (_q: string, proposal: string) => proposal);
  assert.ok(text(fresh, DOC).includes('`copy`'));
  assert.match(text(fresh, 'workspace.yaml'), /^questions: required/m);
  assert.equal((await check(fresh)).code, 0, 'nothing is being built yet');

  const { work } = repo({ 'workspace.yaml': 'project: t\nbranches:\n  base: main\n' });
  update({ root: work, template: TEMPLATE, allowDirty: true });
  assert.ok(text(work, DOC).includes('`copy`'));
  assert.doesNotMatch(text(work, 'workspace.yaml'), /questions/);
  assert.deepEqual(update({ root: work, template: TEMPLATE, allowDirty: true }).written, []);
});

test('FR-WSP-27.AC1: what is missing first, by what it costs; --write adds a question and keeps the answers', async () => {
  const mine = sheet({ told: ['missing: nobody is told; Ana, in March', ''], copy: ['missing: the plan has none; Ana, today', ''], day: null });
  const { work } = repo({ 'workspace.yaml': 'project: t\n', [DOC]: mine });
  const before = await run(work, ['questions']);
  assert.ok(before.out.indexOf('copy ') < before.out.indexOf('told '), before.out);
  assert.match(before.out, /With no answer \(1\)\n {2}money {2}day/);
  assert.match(before.out, /0 answered · 31 do not apply · 0 in part · 2 missing · 1 to look at, of 34/);
  assert.equal(text(work, DOC), mine, 'it only looks');
  await run(work, ['questions', '--write']);
  assert.equal(text(work, DOC).replace(/^\| `day` .*\n/m, ''), mine);
  assert.match(text(work, DOC), /^\| `day` \| Whose day/m);
  assert.equal(JSON.parse((await run(work, ['questions', '--json'])).out).questions.length, LIST.length);
});

test('FR-WSP-28.AC1: an answer says where it is seen: a file that is there, or a day not long ago', async () => {
  const { work } = repo({
    'workspace.yaml': 'project: t\n',
    'src/(app)/receipt.ts': '',
    [DOC]: sheet({
      receipt: ['A key saved with the change', 'A test, `src/(app)/receipt.ts:12`, and `pnpm test`'],
      locked: ['The row of the customer', '`src/gone.ts`'],
      copy: ['Daily, in another account', `outside: the provider · ${daysAgo(7)}`],
      restored: ['In forty minutes', `outside: the note · ${daysAgo(400)}`],
      keys: ['Only Ana', 'outside: the provider'],
      told: ['Ana, by mail', ''],
      holes: ['does not apply', ''],
      door: ['partly: nine of the ten', '`src/(app)/receipt.ts`'],
    }),
  });
  const { code, out } = await check(work);
  assert.equal(code, 0, out);
  assert.match(out, /1 of 34 questions of the product with no answer: holes/);
  assert.match(out, /1 known to be missing, or kept in part: door/);
  assert.match(out, /locked · src\/gone\.ts is not there/);
  assert.match(out, /restored · it was last looked at on/);
  assert.match(out, /keys · it was seen outside, and does not say which day/);
  assert.match(out, /told · it does not say where that is seen/);
  assert.doesNotMatch(out, /receipt ·|copy ·/);
});

test('FR-WSP-28.AC2: a new project does not build with one unanswered; one that exists is told', async () => {
  const { work } = repo({ 'workspace.yaml': 'project: t\nquestions: required\n', [DOC]: sheet({ copy: ['', ''] }) });
  assert.equal((await check(work)).code, 0);
  write(work, { 'spec/changes/archive/DEV-001/tasks.md': '# Tasks\n' });
  assert.equal((await check(work)).code, 0, 'what was built before is not looked at');
  write(work, { 'spec/changes/DEV-002/tasks.md': '# Tasks\n' });
  const r = await check(work);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /no answer: copy\. spec\/changes\/DEV-002\/tasks\.md is ready to be built/);
  write(work, { 'workspace.yaml': 'project: t\n' });
  assert.equal((await check(work)).code, 0);
  // A gap that is known, with who closes it, does not stop anyone.
  write(work, { 'workspace.yaml': 'project: t\nquestions: required\n', [DOC]: sheet({ copy: ['missing: the plan has none; Ana, today', ''] }) });
  const known = await check(work);
  assert.equal(known.code, 0);
  assert.match(known.out, /1 known to be missing, or kept in part: copy/);
});

test('a project that does not follow OpenPEDD from npm, and has no sheet, hears nothing', async () => {
  const { work } = repo({ 'workspace.yaml': 'project: t\n' });
  assert.equal((await check(work)).out, '✓ questions');
  assert.match((await run(work, ['questions'])).out, /--write brings it[\s\S]*34 to look at, of 34/);
});
