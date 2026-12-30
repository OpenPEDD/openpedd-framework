#!/usr/bin/env node
// Before the package is packed: the repository's template/, skills/, agents/ and the documents a project reads go inside it,
// so all of them are at this CLI's version, with no network (DEC-42, DEC-85). The copies are not committed.
import { cpSync, existsSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
// `--clean`, once it is packed: a copy left behind would be read as one more document of this repository, and grow old.
if (process.argv.includes('--clean')) {
  for (const d of ['template', 'skills', 'agents', 'framework']) rmSync(join(here, d), { recursive: true, force: true });
  process.exit(0);
}

const from = fileURLToPath(new URL('../../../template', import.meta.url));
const to = fileURLToPath(new URL('../template', import.meta.url));
if (!existsSync(from)) {
  console.error(`no template at ${from}`);
  process.exit(1);
}
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
// npm and pnpm never pack a .gitignore: it travels as gitignore, and pedd init names it back.
const rename = (dir: string): void => {
  for (const n of readdirSync(dir)) {
    const f = join(dir, n);
    if (statSync(f).isDirectory()) rename(f);
    else if (n === '.gitignore') renameSync(f, join(dir, 'gitignore'));
  }
};
rename(to);
console.log(`template/ copied into the package from ${from}`);

const repo = fileURLToPath(new URL('../../..', import.meta.url));
/** A folder of the repository into the package; a skill's tests and their fixtures stay behind. */
const carry = (what: string, into: string): void => {
  rmSync(join(here, into), { recursive: true, force: true });
  cpSync(join(repo, what), join(here, into), { recursive: true, filter: (src) => !/[\\/]test([\\/]|$)/.test(src.slice(repo.length)) });
};
carry('skills', 'skills');
carry('agents', 'agents');
rmSync(join(here, 'framework'), { recursive: true, force: true });
for (const folder of ['architecture', 'rules', 'domain']) carry(`spec/foundations/${folder}`, `framework/${folder}`);
console.log('skills/, agents/ and the framework documents copied into the package');
