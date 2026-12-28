// `pedd add`: brings an optional piece to a project already on OpenPEDD, as `pedd init` brings it to a new one (DEC-82).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { diffLines, templateDir } from '../init.js';
import { backup, stampOf } from '../lib/backup.js';
import { UsageError } from '../lib/errors.js';
import { VERSION } from '../lib/version.js';
import { readWorkspace } from '../lib/workspace.js';
import { PIECES, pieceWrites } from '../options.js';
import type { Command, Io } from './command.js';
import { green, options, projectRoot, yellow } from './command.js';

function run(args: string[], { cwd, out }: Io): number {
  const { opts, rest } = options(args, ['root'], ['dry-run']);
  const [name, more] = rest;
  if (!name || more || !(name in PIECES)) throw new UsageError(`pedd add <piece>: ${Object.keys(PIECES).join(', ')}`);
  const root = projectRoot(cwd, opts);
  const ws = readWorkspace(root);
  if (!ws.found) throw new UsageError('this folder has no workspace.yaml: run pedd init first');
  const read = (p: string) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null);
  const writes = pieceWrites(name, templateDir(), ws.spec, read);
  if (!writes.length) {
    out(`${green('✓')} ${name} is already here`);
    return 0;
  }
  if (opts['dry-run']) {
    for (const w of writes) for (const l of [`${w.before === null ? 'create' : 'change'} ${w.path}`, ...diffLines(w.before, w.after)]) out(l);
    return 0;
  }
  const stamp = stampOf(new Date());
  const manifestPath = join(root, '.pedd', 'manifest.json');
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { template: VERSION };
  const files: Record<string, string> = { ...manifest.files };
  for (const w of writes) {
    const saved = w.before === null ? null : backup(root, w.path, stamp);
    mkdirSync(dirname(join(root, w.path)), { recursive: true });
    writeFileSync(join(root, w.path), w.after);
    files[w.path] = createHash('sha256').update(w.after).digest('hex');
    out(`  ${yellow('+')} ${w.path}: ${saved ? `changed · backup in ${saved}` : 'created'}`);
  }
  mkdirSync(dirname(manifestPath), { recursive: true });
  writeFileSync(
    manifestPath,
    `${JSON.stringify({ ...manifest, files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) }, null, 2)}\n`,
  );
  out(`Next: ${PIECES[name].next}.`);
  return 0;
}

export const addCommand: Command = {
  name: 'add',
  usage: `  pedd add <piece> [--dry-run] [--root <dir>]
      Brings an optional piece to a project already on OpenPEDD (DEC-82): its documents, its rows in Additional Rules and
      its line in workspace.yaml. What is there stays; a file it changes is backed up first. The pieces: ${Object.keys(PIECES).join(', ')}.
      A new project is asked for each by pedd init.`,
  run,
};
