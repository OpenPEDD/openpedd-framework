// pedd install: the framework's skills and agents into the project's .claude/, where Claude Code
// reads them (ARCH-04). From the OpenPEDD checkout this CLI runs from, or --from another one. Copies
// by default; --link links each instead, to try work not merged yet (the link follows that checkout's
// branch). A folder of the same name that is not OpenPEDD's is kept, unless --force.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PeddError } from './lib/errors.js';

export class InstallError extends PeddError {
  constructor(message: string) {
    super(message, 2);
  }
}

export interface InstallItem {
  kind: 'skill' | 'agent';
  name: string;
  from: string;
  to: string;
  result: string;
}
export interface InstallReport {
  source: string;
  root: string;
  link: boolean;
  items: InstallItem[];
}
export interface InstallOptions {
  root: string;
  from?: string;
  link?: boolean;
  force?: boolean;
}

const OURS = /<!-- Source: OpenPEDD/;
const HERE = dirname(fileURLToPath(import.meta.url));

/** The OpenPEDD checkout with skills/ and agents/: --from, then the one this CLI belongs to. */
export function sourceOf(from?: string): string {
  const candidates = from ? [resolve(from)] : [resolve(HERE, '../../..'), resolve(HERE, '..')];
  const found = candidates.find((d) => existsSync(join(d, 'skills')) && existsSync(join(d, 'agents')));
  if (!found)
    throw new InstallError(
      from ? `${from} has no skills/ and agents/: pass the OpenPEDD checkout` : 'this pedd carries no skills: pass --from <an OpenPEDD checkout>',
    );
  return found;
}

const isOurs = (path: string): boolean => {
  try {
    if (lstatSync(path).isSymbolicLink()) return true;
    const file = lstatSync(path).isDirectory() ? join(path, 'SKILL.md') : path;
    return existsSync(file) && OURS.test(readFileSync(file, 'utf8'));
  } catch {
    return false;
  }
};

const REPO = 'https://github.com/openpedd/openpedd-framework/blob/main/';

/** A skill links to our spec from where it is in our repository; in a project that is nowhere: it goes to the web. */
function linkToRepo(path: string): void {
  if (statSync(path).isDirectory()) {
    for (const n of readdirSync(path)) linkToRepo(join(path, n));
    return;
  }
  if (!path.endsWith('.md')) return;
  const text = readFileSync(path, 'utf8');
  const after = text.replace(/\]\((?:\.\.\/)+(spec\/[^)\s]+)\)/g, `](${REPO}$1)`);
  if (after !== text) writeFileSync(path, after);
}

/** Whether the project already has a skill of ours. */
export function installed(root: string): boolean {
  const dir = join(root, '.claude', 'skills');
  return existsSync(dir) && readdirSync(dir).some((n) => isOurs(join(dir, n)));
}

/** Installs every skill and agent of the source into <root>/.claude. Returns what it did, per item. */
export function install({ root, from, link = false, force = false }: InstallOptions): InstallReport {
  const source = sourceOf(from);
  const items: Omit<InstallItem, 'result'>[] = [
    ...readdirSync(join(source, 'skills'))
      .filter((n) => existsSync(join(source, 'skills', n, 'SKILL.md')))
      .map((n) => ({ kind: 'skill' as const, name: n, from: join(source, 'skills', n), to: join(root, '.claude', 'skills', n) })),
    ...readdirSync(join(source, 'agents'))
      .filter((n) => n.endsWith('.md'))
      .map((n) => ({
        kind: 'agent' as const,
        name: n.replace(/\.md$/, ''),
        from: join(source, 'agents', n),
        to: join(root, '.claude', 'agents', n),
      })),
  ];
  const done: InstallItem[] = [];
  for (const it of items) {
    let exists = false;
    try {
      lstatSync(it.to);
      exists = true;
    } catch {}
    if (exists && !force && !isOurs(it.to)) {
      done.push({ ...it, result: "kept: not OpenPEDD's (--force replaces it)" });
      continue;
    }
    if (exists) rmSync(it.to, { recursive: true, force: true });
    mkdirSync(dirname(it.to), { recursive: true });
    if (link) symlinkSync(it.from, it.to);
    // A skill's tests and their fixtures stay in the framework.
    else {
      cpSync(it.from, it.to, { recursive: true, filter: (src: string) => !/[\\/]test([\\/]|$)/.test(src.slice(it.from.length)) });
      linkToRepo(it.to);
    }
    done.push({ ...it, result: exists ? (link ? 'relinked' : 'replaced') : link ? 'linked' : 'copied' });
  }
  return { source, root, link, items: done };
}
