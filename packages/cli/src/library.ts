// The framework's documents this pedd carries, at its own version: what a project's agents read, with no network (DEC-85).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PeddError } from './lib/errors.js';

const HERE = dirname(fileURLToPath(import.meta.url));
/** What travels: how a product is built and defined. What was surveyed and why it was decided stay in the repository. */
export const CARRIED = ['architecture', 'rules', 'domain'];

export interface Guide {
  /** `sectors`, `items/data`. */
  name: string;
  /** `ARCH-42`, and each rule of a file of rules. */
  ids: string[];
  title: string;
  description: string;
  path: string;
}

export function libraryDir(): string {
  const found = [resolve(HERE, '../framework'), resolve(HERE, '../../../spec/foundations')].find((d) => existsSync(join(d, 'architecture')));
  if (!found) throw new PeddError(`this pedd carries no documents: reinstall @openpedd/cli`, 3);
  return found;
}

export function guides(dir = libraryDir()): Guide[] {
  return CARRIED.flatMap((folder) =>
    (readdirSync(join(dir, folder), { recursive: true }) as string[])
      .map((p) => p.replace(/\\/g, '/'))
      .filter((p) => p.endsWith('.md') && !/(^|\/)(README|index)\.md$/.test(p))
      .sort()
      .map((p) => {
        const path = join(dir, folder, p);
        const text = readFileSync(path, 'utf8');
        const field = (k: string) => text.match(new RegExp(`^${k}: *"?(.*?)"?$`, 'm'))?.[1] ?? '';
        const ids = [...text.matchAll(/^#{1,2} `?((?:ARCH|ENT|RULE)-\d+)\b/gm)].map((m) => m[1]);
        return { name: p.replace(/\.md$/, ''), ids, title: field('title'), description: field('description').replace(/^[A-Z]+-\d+ · /, ''), path };
      }),
  );
}

/** A document, or one rule of it, by its name or its ID; null when there is none. */
export function readGuide(asked: string, dir = libraryDir()): string | null {
  const key = asked.replace(/\.md$/, '');
  const all = guides(dir);
  const byName = all.find((g) => g.name === key) ?? all.find((g) => g.name.endsWith(`/${key}`));
  const found = byName ?? all.find((g) => g.ids.includes(key.toUpperCase()));
  if (!found) return null;
  const text = readFileSync(found.path, 'utf8').replace(/^---\n[\s\S]*?\n---\n+/, '');
  if (byName || found.ids.length === 1) return text;
  const lines = text.split('\n');
  const at = lines.findIndex((l) => new RegExp(`^## \`?${key}\\b`, 'i').test(l));
  if (at < 0) return text;
  const end = lines.findIndex((l, i) => i > at && /^## /.test(l));
  return lines.slice(at, end < 0 ? undefined : end).join('\n');
}
