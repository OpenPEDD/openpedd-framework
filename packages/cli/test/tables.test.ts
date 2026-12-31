// The check `tables` and the piece `validation` (ARCH-40, ARCH-41, DEC-83).
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { main } from '../dist/cli.js';
import { init } from '../dist/init.js';
import { repo, write } from './helpers.ts';

type Row = Record<string, unknown>;
const of = (table: string) => ({ schema: 'public', table });
const col = (table: string, name: string, type = 'text', notNull = true): Row => ({ entityType: 'columns', ...of(table), name, type, notNull });
const index = (table: string, isUnique: boolean, ...columns: string[]): Row => ({
  entityType: 'indexes',
  ...of(table),
  name: `${table}_${columns.join('_')}`,
  isUnique,
  columns: columns.map((value) => ({ value, isExpression: false })),
});
const table = (name: string, ...rows: Row[]): Row[] => [
  { entityType: 'tables', schema: 'public', name, isRlsEnabled: true },
  col(name, 'id', 'uuid'),
  { entityType: 'pks', ...of(name), name: `${name}_pkey`, columns: ['id'] },
  ...rows,
];
const fk = (from: string, column: string, to: string): Row => ({
  entityType: 'fks',
  ...of(from),
  name: `${from}_${column}`,
  columns: [column],
  schemaTo: 'public',
  tableTo: to,
  columnsTo: ['id'],
});
const DDL = [
  ...table('crate', col('crate', 'data', 'jsonb')),
  ...table('bill', col('bill', 'number'), index('bill', true, 'number'), col('bill', 'total', 'numeric(12,2)'), col('bill', 'seller_id', 'uuid')),
  ...table(
    'line',
    col('line', 'bill_id', 'uuid'),
    fk('line', 'bill_id', 'bill'),
    col('line', 'number', 'integer'),
    index('line', true, 'number', 'bill_id'),
  ),
  ...table('visit', col('visit', 'code'), index('visit', true, 'code'), col('visit', 'bill_id', 'uuid'), fk('visit', 'bill_id', 'bill')),
  ...table('claim', col('claim', 'code'), index('claim', true, 'code'), ...'abcdefg'.split('').map((n) => col('claim', n, 'text', false))),
  ...table(
    'good',
    col('good', 'code'),
    index('good', true, 'code'),
    col('good', 'price', 'numeric(12,2)'),
    { entityType: 'checks', ...of('good'), name: 'good_price', value: '"good"."price" >= 0' },
    col('good', 'bill_id', 'uuid'),
    fk('good', 'bill_id', 'bill'),
    index('good', false, 'bill_id', 'code'),
  ),
];
const WS = 'project: t\nvalidation: { library: zod }\nviews:\n  data-model: { path: db/snapshot.json, format: drizzle }\n';
const DOC = 'spec/foundations/architecture/tables.md';
const doc = (...rows: string[]) =>
  `---\ntitle: Tables\ndescription: d\nowner: K\nversion: "1.0"\nupdated: "2026-12-30"\n---\n\n| Table | One row is | Told apart by | Pattern | Accepted |\n|---|---|---|---|---|\n${rows.join('\n')}\n`;

async function run(cwd: string, args: string[]) {
  const out: string[] = [];
  const code = await main(args, { cwd, out: (l) => out.push(l), err: (l) => out.push(l) });
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the colors of the terminal
  return { code, out: out.join('\n').replace(/\x1b\[\d+m/g, '') };
}
const check = (cwd: string) => run(cwd, ['check', '--only', 'tables']);
const said = (out: string, word: string) => out.split('\n').find((l) => l.includes(`: ${word} · `)) ?? '';

test('FR-VEW-45.AC1: what the shape of each table leaves open, one warning per question, and none fails', async () => {
  const { work } = repo({ 'workspace.yaml': WS, 'db/snapshot.json': JSON.stringify({ version: '10', dialect: 'postgres', ddl: DDL }) });
  const r = await check(work);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /6 of 6 tables with the eight questions unanswered/);
  assert.match(said(r.out, 'apart'), /many: crate \(ARCH/);
  assert.match(said(r.out, 'typed'), /column: crate\.data \(ARCH/);
  assert.match(said(r.out, 'limit'), /write: bill \(1\) \(ARCH/);
  assert.match(said(r.out, 'relation'), /exists: bill\.seller_id \(ARCH/);
  assert.match(said(r.out, 'index'), /grows: line \(1\), visit \(1\) \(ARCH/);
  assert.match(said(r.out, 'optional'), /apart: claim \(7 of 8\) \(ARCH/);
  assert.doesNotMatch(r.out, /validates/);
});

test('FR-VEW-45.AC2: a warning is accepted with its reason, and a row says what it lacks', async () => {
  const { work } = repo({ 'workspace.yaml': WS, 'db/snapshot.json': JSON.stringify({ version: '10', dialect: 'postgres', ddl: DDL }) });
  write(work, {
    [DOC]: doc(
      '| `crate` | What there is of a lot | Nothing | quantity | apart: it is a log |',
      '| `bill` | A bill | Its number | — | |',
      '| `gone` | x | x | x | |',
    ),
  });
  const r = await check(work);
  assert.equal(r.code, 0, r.out);
  assert.equal(said(r.out, 'apart'), '');
  assert.match(said(r.out, 'typed'), /crate/);
  assert.match(r.out, /`bill` does not say its pattern/);
  assert.match(r.out, /`gone` is no table of the product/);
  assert.match(r.out, /4 of 6 tables/);
});

test('FR-VEW-45.AC3: tables in SQL with no ORM, and no validator, are said', async () => {
  const { work } = repo({ 'workspace.yaml': 'project: t\n', 'db/migrations/1.sql': 'create table a (id int);\n' });
  const r = await check(work);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /db\/migrations\/1\.sql: the tables are in SQL/);
  assert.match(r.out, /pedd add validation/);
  const { work: none } = repo({ 'workspace.yaml': 'project: t\n', 'test/fixtures/migrations/1.sql': 'create table a (id int);\n' });
  assert.equal((await check(none)).out, '✓ tables');
});

const text = (dir: string, p: string) => readFileSync(join(dir, p), 'utf8');
const RULES = 'spec/foundations/architecture/rules.md';
const VALIDATION = 'spec/foundations/architecture/validation.md';
const dir = () => mkdtempSync(join(tmpdir(), 'pedd-validation-'));
// Named, since init.test.ts packs a copy into the package while it runs.
const TEMPLATE = join(import.meta.dirname, '../../../template');
const start = async (root: string, answer?: string) => {
  return init({ root, yes: answer === undefined, template: TEMPLATE }, async (q, proposal) =>
    answer !== undefined && q.includes('validates the data') ? answer : proposal,
  );
};

test('FR-WSP-22.AC1: init proposes Zod, takes another, and leaves it out only when told none', async () => {
  const plain = dir();
  await start(plain);
  assert.ok(existsSync(join(plain, VALIDATION)) && existsSync(join(plain, DOC)));
  assert.match(text(plain, 'workspace.yaml'), /^validation: \{ library: zod \}/m);
  assert.equal(text(plain, RULES).match(/ARCH-41/g)?.length, 1);
  assert.match(text(plain, 'spec/foundations/architecture/README.md'), /\[Validation\]\(validation\.md\)/);
  assert.equal((await run(plain, ['check'])).code, 0);

  const other = dir();
  await start(other, 'valibot');
  assert.match(text(other, 'workspace.yaml'), /^validation: \{ library: valibot \}/m);

  const none = dir();
  assert.ok((await start(none, 'none')).options.left.includes('validation'));
  assert.ok(!existsSync(join(none, VALIDATION)));
  assert.doesNotMatch(text(none, 'workspace.yaml'), /^validation:/m);
});

test('FR-WSP-22.AC2: pedd add validation brings it once to a project that exists', async () => {
  const { work } = repo({ 'workspace.yaml': 'project: t\n' });
  assert.equal((await run(work, ['add', 'validation'])).code, 0);
  assert.match(text(work, 'workspace.yaml'), /^validation: \{ library: zod \}/m);
  assert.match(text(work, RULES), /\| Valid data \| build \|/);
  assert.match((await run(work, ['add', 'validation'])).out, /already here/);
});

test('ARCH-38, a small request: only its tasks, each with its steps once, and it does not close with one open', async () => {
  const small = dir();
  await start(small);
  // Its questions of the product are another test's.
  write(small, { 'workspace.yaml': text(small, 'workspace.yaml').replace(/^questions: required.*\n/m, '') });
  const TASKS = 'spec/changes/DEV-001/tasks.md';
  write(small, { [TASKS]: '# DEV-001 · Tasks\n\n## 1.1 · The amount accepts a comma\n\nCovers: none\nTouches: action\nBlocked by: none\n' });
  assert.equal((await run(small, ['task', 'DEV-001', 'steps'])).code, 0);
  assert.equal(text(small, TASKS).match(/\| Valid data \|/g)?.length, 1);
  const r = await run(small, ['status', 'DEV-001']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /The amount accepts a comma/);
  assert.notEqual((await run(small, ['task', 'DEV-001', 'close', '1.1'])).code, 0);
  assert.equal((await run(small, ['check'])).code, 0);
  assert.notEqual((await run(small, ['status', 'DEV-002'])).code, 0);
});
