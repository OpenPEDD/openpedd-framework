// pedd update, pedd read and the check `kept-up` (DEC-85, FR-WSP-23 to FR-WSP-25).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { main } from '../dist/cli.js';
import { VERSION } from '../dist/lib/version.js';
import { keptUpOf, update } from '../dist/update.js';
import { repo, write } from './helpers.ts';

// Named, since init.test.ts packs a copy into the package while it runs.
const template = join(import.meta.dirname, '../../../template');
const text = (dir: string, p: string) => readFileSync(join(dir, p), 'utf8');
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const go = (root: string, more = {}) => update({ root, template, allowDirty: true, ...more });
const run = async (cwd: string, args: string[]) => {
  const out: string[] = [];
  const code = await main(args, { cwd, out: (l) => out.push(l), err: (l) => out.push(l) });
  return { code, out: out.join('\n') };
};
const WS = 'project: t\nbranches:\n  base: main\n';
const CI = '.github/workflows/pedd.yml';
const LIB = 'scripts/lib.ts';

test('the version it writes in a project is the one of the package', () => {
  assert.equal(VERSION, JSON.parse(text(join(import.meta.dirname, '..'), 'package.json')).version);
});

test('FR-WSP-23.AC1: a project with none of it gets all of it, keeping what it had, and only once', () => {
  const { work } = repo({ 'workspace.yaml': WS, 'AGENTS.md': '# Ours\n\nNever on a Friday.\n', 'package.json': '{\n    "name": "t"\n}\n' });
  const r = go(work);
  const agents = text(work, 'AGENTS.md');
  assert.match(agents, /^# Ours\n\nNever on a Friday\.\n\n<!-- pedd -->/);
  assert.match(agents, /always used, without being asked/);
  assert.match(text(work, 'CLAUDE.md'), /^@AGENTS\.md$/m);
  assert.equal(JSON.parse(text(work, 'package.json')).devDependencies['@openpedd/cli'], VERSION);
  assert.match(text(work, 'package.json'), /^ {4}"name"/m);
  assert.match(text(work, CI), /branches: \[main\]/);
  assert.match(text(work, '.github/dependabot.yml'), /target-branch: main[\s\S]*allow: \[\{ dependency-name: "@openpedd\/\*" \}\]/);
  assert.doesNotMatch(agents, /or `npx pedd/);
  for (const s of ['rules', 'tables']) assert.ok(existsSync(join(work, `spec/foundations/architecture/${s}.md`)));
  assert.ok(!existsSync(join(work, LIB)), 'a script it did not have is not brought');
  assert.equal(r.edited.length, 0);
  assert.deepEqual(go(work).written, []);
});

test('its instructions were only in CLAUDE.md: the block goes to AGENTS.md, and is not said twice', () => {
  const { work } = repo({ 'workspace.yaml': WS, 'CLAUDE.md': '# Ours\n\n<!-- pedd -->\nold\n<!-- /pedd -->\n' });
  go(work);
  assert.equal(text(work, 'CLAUDE.md'), '@AGENTS.md\n\n# Ours\n\n\n');
  assert.match(text(work, 'AGENTS.md'), /<!-- pedd -->/);
});

test('FR-WSP-23.AC2: what is as we left it is changed with a backup; what somebody edited is kept until it is named', () => {
  const old = '// old\n';
  const { work } = repo({
    'workspace.yaml': WS,
    [LIB]: old,
    [CI]: 'name: pedd\n# mine\n',
    '.pedd/manifest.json': JSON.stringify({ template: '0.1.0', files: { [LIB]: sha(old), [CI]: sha('name: pedd\n') } }),
  });
  const r = go(work);
  assert.equal(r.from, '0.1.0');
  assert.equal(text(work, LIB), text(template, 'scripts/lib.ts'));
  assert.deepEqual(
    r.edited.map((e) => e.path),
    [CI],
  );
  assert.match(r.edited[0].diff.join('\n'), /-# mine/);
  assert.match(text(work, CI), /# mine/);
  assert.equal(go(work, { force: [CI] }).written[0].path, CI);
  assert.doesNotMatch(text(work, CI), /# mine/);
});

test('FR-WSP-23.AC3 · FR-WSP-23.AC4: it stops over work with no commit, previews, and leaves the sheets a project filled', async () => {
  const mine = '---\ntitle: Tables\n---\n\nFilled.\n';
  const { work } = repo({ 'workspace.yaml': WS, 'spec/foundations/architecture/tables.md': mine });
  write(work, { 'new.txt': 'x' });
  assert.throws(() => update({ root: work, template }), /no commit/);
  assert.ok(!existsSync(join(work, 'AGENTS.md')));
  assert.match(update({ root: work, template, dryRun: true }).diff.join('\n'), /create AGENTS\.md/);
  assert.ok(!existsSync(join(work, 'AGENTS.md')));
  go(work);
  assert.equal(text(work, 'spec/foundations/architecture/tables.md'), mine);
});

test('a pedd taken from git stays, and it says how to have it from npm', () => {
  const { work } = repo({ 'workspace.yaml': WS, 'package.json': '{ "devDependencies": { "@openpedd/cli": "git+https://x/y.git" } }\n' });
  assert.match(go(work).notes.join('\n'), /to have it from npm/);
  assert.match(text(work, 'package.json'), /git\+https/);
  assert.equal(keptUpOf(work, template), null);
});

test('FR-WSP-24.AC1: a document, one rule of many, and one there is not', async () => {
  const { work } = repo({});
  assert.match((await run(work, ['read', 'sectors'])).out, /^# ARCH-42 · The sectors/);
  const rule = (await run(work, ['read', 'RULE-41'])).out;
  assert.match(rule, /^## RULE-41/);
  assert.doesNotMatch(rule, /RULE-40/);
  assert.match((await run(work, ['read', 'items/data'])).out, /^# Data/);
  const none = await run(work, ['read', 'nothing']);
  assert.notEqual(none.code, 0);
  assert.match(none.out, /pedd read lists them/);
  assert.match((await run(work, ['read'])).out, /^sectors +ARCH-42/m);
});

test('FR-WSP-25.AC1: a project with pedd among its dependencies fails when it is left behind', async () => {
  const { work } = repo({ 'workspace.yaml': WS, 'package.json': '{ "name": "t" }\n' });
  const check = () => run(work, ['check', '--only', 'kept-up']);
  assert.equal((await check()).code, 0);
  go(work);
  assert.equal((await check()).code, 0, (await check()).out);
  write(work, {
    'AGENTS.md': text(work, 'AGENTS.md').replace('always used', 'sometimes used'),
    'CLAUDE.md': '# Mine\n',
    '.pedd/manifest.json': JSON.stringify({ template: '0.1.0' }),
  });
  const r = await check();
  assert.equal(r.code, 1);
  assert.match(r.out, /AGENTS\.md: what it says of OpenPEDD is not that of/);
  assert.match(r.out, /CLAUDE\.md: it does not read AGENTS\.md/);
  assert.match(r.out, /at 0\.1\.0, and the pedd installed is/);
});

test('what was owed before a change is said, and only what the change adds fails', async () => {
  const prd = (n: number, criteria: string) =>
    `---\ntitle: Jobs\ndescription: d\nowner: K\nversion: "1.0"\nupdated: "2026-12-30"\nstatus: live\n---\n\n# Jobs\n\n## Functional requirements\n\n| ID | Requirement | Criteria | Status |\n|---|---|---|---|\n| \`FR-JOB-01\` | It opens | ${criteria} | \`live\` |\n\n${'x '.repeat(n)}\n`;
  const PRD = 'spec/modules/jobs/prd.md';
  const old = "test('FR-JOB-01.AC1', () => {});\n";
  const { work } = repo({
    'workspace.yaml': WS,
    [PRD]: prd(1, '`AC1` · `AC2`'),
    'test/a.test.ts': `${old}// changed\n`,
    'tests.lock': `${sha(old)}  test/a.test.ts\n`,
  });
  const against = (...more: string[]) => run(work, ['check', '--only', 'criteria,locked', ...more]);
  assert.equal((await against()).code, 1);
  let r = await against('--against', 'HEAD');
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /1 criteria had no test before this change either: FR-JOB-01\.AC2/);
  assert.match(r.out, /1 locked tests were already another/);
  write(work, { [PRD]: prd(1, '`AC1` · `AC2` · `AC3`') });
  r = await against('--against', 'HEAD');
  assert.equal(r.code, 1);
  assert.match(r.out, /FR-JOB-01\.AC3: no test/);
  write(work, { [PRD]: prd(1, '`AC1` · `AC2`'), 'test/a.test.ts': '// the test is gone\n' });
  r = await against('--against', 'HEAD');
  assert.match(r.out, /FR-JOB-01\.AC1: no test/);
  assert.match(r.out, /changed after it was locked/);
});

test('branches.check: false leaves the branch check out of CI, and the rest is kept up as any', () => {
  const { work } = repo({ 'workspace.yaml': 'project: t\nbranches:\n  base: main\n  check: false\n' });
  go(work);
  const ci = text(work, CI);
  assert.doesNotMatch(ci, /Branch check|needs:|\*version|&version/);
  assert.match(ci, / {6}- name: The pedd of this project\n {8}run: \|\n/);
  assert.match(ci, /pedd check/);
  // Every line of it is one of the whole file, and each step is there once.
  const whole = text(template, CI).replace('branches: [dev]', 'branches: [main]').split('\n');
  for (const l of ci.split('\n').filter((x) => !x.startsWith('#') && !/^ {6}- name: The pedd|^jobs:|^ {2}check:/.test(x))) {
    assert.ok(whole.includes(l), `not a line of the template: ${l}`);
  }
  assert.equal(ci.match(/- name: pedd check/g)?.length, 1);
  assert.equal(ci.match(/GITHUB_ENV/g)?.length, 1);
  assert.deepEqual(go(work).edited, []);
});

test('a skill in a project links to this repository, and the check leaves it alone', async () => {
  const { work } = repo({ 'workspace.yaml': WS, 'spec/README.md': '# Spec\n' });
  assert.equal((await run(work, ['install'])).code, 0);
  const skill = text(work, '.claude/skills/design/SKILL.md');
  assert.doesNotMatch(skill, /\]\(\.\.\/\.\.\/spec/);
  assert.match(skill, /\]\(https:\/\/github\.com\/openpedd\/openpedd-framework\/blob\/main\/spec\//);
  assert.equal((await run(work, ['check', '--only', 'links'])).code, 0);
});

test('the Dependabot we left follows the base; one the project wrote stays', () => {
  const { work } = repo({ 'workspace.yaml': WS });
  go(work);
  write(work, { 'workspace.yaml': WS.replace('main', 'dev') });
  go(work);
  assert.match(text(work, '.github/dependabot.yml'), /target-branch: dev/);
  write(work, { '.github/dependabot.yml': 'version: 2\nupdates: []\n' });
  assert.deepEqual(go(work).edited, []);
  assert.equal(text(work, '.github/dependabot.yml'), 'version: 2\nupdates: []\n');
});
