// `pedd update`: the framework's files of this project at the version of the pedd installed in it (FR-WSP-23).
import { installed } from '../install.js';
import { PACKAGE } from '../lib/dependency.js';
import { update } from '../update.js';
import type { Command, Io } from './command.js';
import { green, options, projectRoot, yellow } from './command.js';

const SHOWN = 12;

function run(args: string[], { cwd, out }: Io): number {
  const { opts } = options(args, ['root', 'force'], ['dry-run', 'allow-dirty', 'json']);
  const root = projectRoot(cwd, opts);
  const force = opts.force?.split(',').map((p) => p.trim());
  const r = update({ root, dryRun: opts['dry-run'], allowDirty: opts['allow-dirty'], force });
  if (opts.json) {
    out(JSON.stringify(r, null, 2));
    return 0;
  }
  if (opts['dry-run']) for (const l of r.diff) out(l);
  else for (const w of r.written) out(`  ${yellow('+')} ${w.path}: ${w.action === 'create' ? 'created' : 'changed, with a backup in .pedd/backups'}`);
  if (!r.written.length) out(`${green('✓')} every file of ours is at ${r.to}`);
  if (r.skills) out(`${green('✓')} ${r.skills} skills and agents at ${r.to}`);
  for (const e of r.edited) {
    out(`${yellow('!')} ${e.path} is not as OpenPEDD left it: kept. To replace it: pedd update --force ${e.path}`);
    for (const l of e.diff.slice(0, SHOWN)) out(`    ${l}`);
    if (e.diff.length > SHOWN) out(`    … ${e.diff.length - SHOWN} lines more`);
  }
  for (const n of r.notes) out(`${yellow('!')} ${n}`);
  if (opts['dry-run']) return 0;
  const next = [
    r.written.some((w) => w.path === 'package.json') && 'install the dependencies',
    !installed(root) && 'pedd install, for the skills',
    'pedd check, for what this version asks',
  ].filter(Boolean);
  out(`Next: ${next.join(' · ')}.`);
  return 0;
}

export const updateCommand: Command = {
  name: 'update',
  usage: `  pedd update [--dry-run] [--force <file,…>|all] [--allow-dirty] [--json] [--root <dir>]
      Brings the framework's files of this project to the version of the pedd it has: OpenPEDD's block in AGENTS.md, the
      line of CLAUDE.md that reads it, the checks in CI, our scripts, the sheets of rules and tables when they are missing,
      the skills where they are installed, and ${PACKAGE} in package.json. The spec and workspace.yaml are never
      touched; a file of ours somebody edited is kept and shown, and --force replaces it. What changes is backed up first.`,
  run,
};
