// The check `written`: what a product does is in its documents (DEC-87, FR-WSP-29).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { waysOut } from '@openpedd/reader';
import { main } from '../dist/cli.js';
import { repo, write } from './helpers.ts';

const git = (cwd: string, ...a: string[]) => execFileSync('git', a, { cwd, stdio: 'pipe' }).toString();
const commit = (cwd: string, message: string) => {
  git(cwd, 'add', '-A');
  git(cwd, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', message);
};
const check = async (cwd: string, ...more: string[]) => {
  const out: string[] = [];
  const code = await main(['check', '--only', 'written', '--against', 'main', ...more], { cwd, out: (l) => out.push(l), err: (l) => out.push(l) });
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the colors of the terminal
  return { code, out: out.join('\n').replace(/\x1b\[\d+m/g, '') };
};
const PRD = 'spec/modules/shop/prd.md';
const prd = (steps: string[], paths: string[] = [], more = '') =>
  `---\ntitle: Shop\ndescription: d\nowner: K\nversion: "0.1"\nupdated: "2026-12-31"\nstatus: draft\n---\n\n# Shop\n\n## Flows\n\n### F1 · Sell\n\n| Step | Role | Does |\n|---|---|---|\n${steps.map((s, i) => `| ${i + 1} | Seller | ${s} |`).join('\n')}\n\n${more}\n\n| Flow | From | If | What changes | Ends in |\n|---|---|---|---|---|\n${paths.map((p) => `| ${p} |`).join('\n')}\n\n## Requirements\n\n| ID | Requirement | Reason | Roles | Criteria | Status |\n|---|---|---|---|---|---|\n| \`FR-SHO-01\` | When a seller sells, the system shall store it | x | Seller | \`AC1\` | \`draft\` |\n`;
const start = () => {
  const { work } = repo({
    'workspace.yaml': 'project: t\nbranches:\n  base: main\ncomponents:\n  - { path: apps/app, modules: [shop] }\n',
    'apps/app/sell.tsx': 'export const a = 1;\n',
    [PRD]: prd(['Picks', 'Confirms']),
  });
  git(work, 'branch', '-M', 'main');
  git(work, 'checkout', '-qb', 'feat/x');
  return work;
};

test('FR-WSP-29.AC1: a change of the product is in a document, or says why it is not', async () => {
  const work = start();
  write(work, { 'apps/app/sell.tsx': 'export const a = 2;\n' });
  const r = await check(work);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /the product changed and no document says so: apps\/app\/sell\.tsx/);
  write(work, { [PRD]: prd(['Picks', 'Confirms'], ['Exception | F1.2 | No signal | It waits | Pending']) });
  assert.equal((await check(work)).code, 0);

  const test_ = start();
  write(test_, { 'apps/app/sell.test.tsx': '1;\n', 'apps/app/sell.stories.tsx': '1;\n', 'scripts/x.ts': '1;\n' });
  assert.equal((await check(test_)).code, 0, 'a test, a story and a script are not what it does');

  const same = start();
  write(same, { 'apps/app/sell.tsx': 'export const a = 3;\n' });
  commit(same, 'refactor(shop): one name\n\nDefinition: as it was,');
  assert.equal((await check(same)).code, 1, 'with no why it is not said');
  write(same, { 'apps/app/sell.tsx': 'export const a = 4;\n' });
  commit(same, 'refactor(shop): one name\n\nDefinition: as it was, only a name inside changed');
  assert.equal((await check(same)).code, 0);
});

test('FR-WSP-29.AC2: a step this branch writes says what leaves it; one that was there is a warning', async () => {
  const work = start();
  const old = await check(work);
  assert.equal(old.code, 0);
  assert.match(old.out, /2 steps of 1 documents have no other way/);
  assert.match((await check(work, '--all')).out, /prd\.md: with no other way, and nobody says why: F1\.1, F1\.2/);
  write(work, { [PRD]: prd(['Picks', 'Confirms', 'Charges']) });
  const added = await check(work);
  assert.equal(added.code, 1);
  assert.match(added.out, /prd\.md: F1\.3: what happens when it goes another way/);
  write(work, { [PRD]: prd(['Picks', 'Confirms', 'Charges'], ['Exception | F1.3 | The card is refused | It says so | Not sold']) });
  assert.equal((await check(work)).code, 0);
  const four = ['Picks', 'Confirms', 'Charges', 'Leaves'];
  write(work, { [PRD]: prd(four, ['Exception | F1.3 | x | y | z'], 'No other path from step 4: it is already sold.') });
  assert.equal((await check(work)).code, 0);
  write(work, { [PRD]: prd(four, ['Exception | F1.3 | x | y | z'], 'No other path from step 4:') });
  assert.equal((await check(work)).code, 1, 'with no why it is not said');
});

test('FR-WSP-29.AC3: a task up to date names a document this branch changed', async () => {
  const work = start();
  const task = (proof: string) =>
    `# T\n\n## 1.1 · Sell\n\nCovers: FR-SHO-01\nTouches: write\nStatus: closed\n\n| Step | State | Proof |\n|---|---|---|\n| Definition up to date | done | ${proof} |\n`;
  const TASKS = 'spec/changes/DEV-001/tasks.md';
  write(work, { 'apps/app/sell.tsx': '4;\n', [PRD]: prd(['Picks', 'Confirms'], ['Alternate | F1.1 | x | y | z']), [TASKS]: task('The Help') });
  assert.match((await check(work)).out, /1\.1: "Definition up to date" is done, and it names no document/);
  write(work, { [TASKS]: task('`FR-SHO-09`') });
  assert.match((await check(work)).out, /FR-SHO-09 is in no document this branch changed/);
  write(work, { [TASKS]: task('`FR-SHO-01` and its flow') });
  assert.equal((await check(work)).code, 0);
});

test('what leaves a step, in the two forms of a flow', () => {
  const form =
    '## Flows\n\n### F1 · Sell\n\n| Field | Says |\n|---|---|\n| Goal | g |\n\n| Step | Role | Does |\n|---|---|---|\n| 1 | Seller | Picks |\n| 2 | System | Shows |\n| 3 | Seller | Confirms |\n\nNo other path from steps 2: only the system acts.\n\nEnds in success: sold.\n\n#### Exception 3a · No credit\n\n| Step | Role | Does |\n|---|---|---|\n| 3a1 | System | Says it |\n\nEnds in failure: nothing.\n';
  assert.deepEqual(
    waysOut(form).map((s) => [s.step, s.paths, s.none]),
    [
      ['1', 0, null],
      ['2', 0, 'only the system acts.'],
      ['3', 1, null],
    ],
  );
  const table =
    '## Flows\n\n### F3 · A\n\n| Step | Role | Does |\n|---|---|---|\n| 1 | X | a |\n| 2 | X | b |\n\n| Flow | From | If | What changes | Ends in |\n|---|---|---|---|---|\n| Alternate | F3.1 · F3.2 | i | w | e |\n';
  assert.deepEqual(
    waysOut(table).map((s) => s.paths),
    [1, 1],
  );
});
