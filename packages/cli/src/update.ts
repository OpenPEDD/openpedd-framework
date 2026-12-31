// pedd update: the framework's files of a project, brought to the version of the pedd it has installed (FR-WSP-23). What the
// project wrote is never touched: the spec, workspace.yaml, and any file of ours somebody edited, which is shown.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { KeptUp } from './checks/kept-up.js';
import { diffLines, fromTemplate, HOOK, MARK, templateDir } from './init.js';
import { install, installed } from './install.js';
import { backup, stampOf } from './lib/backup.js';
import { PACKAGE, withDependency } from './lib/dependency.js';
import { PeddError } from './lib/errors.js';
import { gitOut } from './lib/git.js';
import { VERSION } from './lib/version.js';
import { readWorkspace } from './lib/workspace.js';

export class UpdateError extends PeddError {}

const CHECKS_IN_CI = '.github/workflows/pedd.yml';
const DEPENDABOT = '.github/dependabot.yml';
/** What a project on OpenPEDD always has: written when it lacks it. */
const BRINGS = [CHECKS_IN_CI, DEPENDABOT, 'scripts/same-rows.sql'];
/** For a project that watched nothing: OpenPEDD's new versions, and not those of everything it uses. */
const onlyOurs = (base: string) => `# Brings each new version of OpenPEDD, by pull request (DEC-85). Then \`pedd update\` runs in its branch.
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    target-branch: ${base}
    schedule: { interval: daily }
    commit-message: { prefix: chore, include: scope }
    allow: [{ dependency-name: "@openpedd/*" }]
    groups:
      openpedd: { patterns: ["@openpedd/*"] }
`;
/** `branches.check: false`: a project whose branches have names of their own gets the check of the spec, and not that of the branch. */
function noBranchJob(text: string): string {
  const from = text.indexOf('  branch:\n    name: Branch check\n');
  const to = text.indexOf('  check:\n    name: Spec checks\n');
  const step = text.slice(from, to).match(/ {6}- &version\n((?: {8}.*\n)+)/)?.[1];
  if (from < 0 || to < from || !step) throw new UpdateError('the template of the checks in CI is not as expected', 3);
  return (
    (text.slice(0, from) + text.slice(to))
      .replace(/ {4}needs: branch\n {4}if: .*\n/, '')
      // By a function: in a text, `$'` would mean what comes after, and the step has one.
      .replace('      - *version\n', () => `      - ${step.trimStart()}`)
      .replace('the branch check\n# first, then the spec checks.', 'the spec checks.\n# The branch check is off: `branches.check` in workspace.yaml.')
  );
}

/** Ours too, kept up only where the project already has them. */
const KEEPS_UP = [
  'scripts/check-links.ts',
  'scripts/check-size.ts',
  'scripts/check-workspace.ts',
  'scripts/check-licenses.ts',
  'scripts/lib.ts',
  '.github/workflows/code-checks.yml',
  '.github/pull_request_template.md',
  HOOK,
];
/** The sheets every project fills: written empty when they are missing, never touched after. */
const SHEETS = ['foundations/architecture/rules.md', 'foundations/architecture/tables.md', 'foundations/architecture/product-questions.md'];
export interface UpdateOptions {
  root: string;
  dryRun?: boolean;
  allowDirty?: boolean;
  /** Files of ours the project edited, or `all`: replaced all the same, after a backup. */
  force?: string[];
  template?: string;
  now?: Date;
}
export interface UpdateReport {
  from: string | null;
  to: string;
  written: { path: string; action: 'create' | 'change' }[];
  /** Ours, different, and nobody says they are as we left them: kept, each with its difference. */
  edited: { path: string; diff: string[] }[];
  skills: number;
  notes: string[];
  diff: string[];
}

const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const lf = (s: string) => s.replace(/\r\n/g, '\n');

const READS = /^@(\.\/)?AGENTS\.md\s*$/m;

/** What `pedd check` compares in a project that takes pedd from npm; null in one that does not. */
export function keptUpOf(root: string, template = templateDir()): KeptUp | null {
  const read = (p: string) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);
  const pkg = JSON.parse(read('package.json') ?? '{}') as Record<string, Record<string, string> | undefined>;
  if (!/^[\^~]?\d/.test(pkg.devDependencies?.[PACKAGE] ?? pkg.dependencies?.[PACKAGE] ?? '')) return null;
  const agents = read('AGENTS.md');
  return {
    version: VERSION,
    files: (JSON.parse(read('.pedd/manifest.json') ?? '{}') as { template?: string }).template ?? null,
    block: lf(MARK.exec(readFileSync(join(template, 'AGENTS.md'), 'utf8'))![0]),
    agents: agents === null ? null : (MARK.exec(lf(agents))?.[0] ?? null),
    claude: READS.test(read('CLAUDE.md') ?? ''),
  };
}

export function update(opts: UpdateOptions): UpdateReport {
  const { root } = opts;
  const tpl = opts.template ?? templateDir();
  const ws = readWorkspace(root);
  if (!ws.found) throw new UpdateError('this folder has no workspace.yaml: run pedd init first', 2);
  if (!opts.dryRun && !opts.allowDirty && gitOut(root, ['status', '--porcelain'])?.trim())
    throw new UpdateError('there are changes with no commit: commit them first, so what this writes is reviewed apart (--allow-dirty goes on)', 2);
  const manifestPath = join(root, '.pedd', 'manifest.json');
  const manifest = (existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}) as {
    template?: string;
    files?: Record<string, string>;
  };
  const hashes = { ...(manifest.files ?? {}) };
  const report: UpdateReport = { from: manifest.template ?? null, to: VERSION, written: [], edited: [], skills: 0, notes: [], diff: [] };
  const read = (p: string) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);
  const ours = (p: string) => readFileSync(join(tpl, p), 'utf8');
  const writes: { path: string; before: string | null; after: string }[] = [];
  const forced = (p: string) => opts.force?.includes('all') || opts.force?.includes(p);

  const asked = (text: string, path: string) => (path === CHECKS_IN_CI && ws.data.branches?.check === false ? noBranchJob(text) : text);
  for (const path of [...BRINGS, ...KEEPS_UP]) {
    const before = read(path);
    if (before === null && !BRINGS.includes(path)) continue;
    const after = path === DEPENDABOT ? onlyOurs(ws.branches.base) : asked(fromTemplate(path, ours(path), { base: ws.branches.base }), path);
    // One the project wrote is its own: it decides what is watched. The one we left follows the base.
    if (path === DEPENDABOT && before !== null && hashes[path] !== sha(before)) continue;
    if (before !== null && lf(before) === lf(after)) continue;
    if (before === null || hashes[path] === sha(before) || forced(path)) writes.push({ path, before, after });
    else report.edited.push({ path, diff: diffLines(before, after) });
  }
  for (const s of SHEETS) {
    const path = `${ws.spec}/${s}`;
    if (read(path) === null) writes.push({ path, before: null, after: ours(`spec/${s}`) });
  }

  // Our block in the agents' instructions, and the line that makes Claude Code read them.
  const block = MARK.exec(ours('AGENTS.md'))![0];
  const agents = read('AGENTS.md');
  const claude = read('CLAUDE.md');
  if (agents === null) writes.push({ path: 'AGENTS.md', before: null, after: ours('AGENTS.md') });
  else {
    const after = MARK.test(agents) ? agents.replace(MARK, () => block) : `${agents.replace(/\n*$/, '\n')}\n${block}\n`;
    if (after !== agents) writes.push({ path: 'AGENTS.md', before: agents, after });
  }
  // Its instructions were only in CLAUDE.md, our block too: the block goes to the file every agent reads.
  const own = agents === null && claude ? claude.replace(MARK, '').replace(/^\n+/, '') : claude;
  if (claude === null) writes.push({ path: 'CLAUDE.md', before: null, after: ours('CLAUDE.md') });
  else if (!READS.test(claude)) writes.push({ path: 'CLAUDE.md', before: claude, after: `@AGENTS.md\n\n${own}` });

  const pkg = read('package.json');
  if (pkg === null) report.notes.push(`there is no package.json: install pedd with npm i -g ${PACKAGE}@${VERSION}`);
  else {
    const after = withDependency(pkg, report.notes);
    if (after) writes.push({ path: 'package.json', before: pkg, after });
  }

  report.written = writes.map((w) => ({ path: w.path, action: w.before === null ? 'create' : 'change' }));
  for (const w of writes) report.diff.push(`${w.before === null ? 'create' : 'change'} ${w.path}`, ...diffLines(w.before, w.after));
  if (opts.dryRun) return report;

  const stamp = stampOf(opts.now ?? new Date());
  for (const w of writes) {
    if (w.before !== null) backup(root, w.path, stamp);
    mkdirSync(dirname(join(root, w.path)), { recursive: true });
    writeFileSync(join(root, w.path), w.after, w.path === HOOK ? { mode: 0o755 } : undefined);
    hashes[w.path] = sha(w.after);
  }
  // Skills are refreshed where the project has them; the first time is `pedd install`.
  if (installed(root)) report.skills = install({ root }).items.filter((i) => !i.result.startsWith('kept')).length;
  if (writes.length || report.from !== VERSION) {
    mkdirSync(dirname(manifestPath), { recursive: true });
    const files = Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(manifestPath, `${JSON.stringify({ template: VERSION, files }, null, 2)}\n`);
  }
  return report;
}
