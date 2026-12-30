// The optional pieces of a project (DEC-82): what only some products need. `pedd init` asks for each, and `pedd add` brings
// one to a project already on OpenPEDD. A piece is its files in the template's options/<piece>/, its rules in the
// project's Additional Rules, and its line in workspace.yaml.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

interface Piece {
  /** What `init` asks: yes or no, or which one when it `offers` several. */
  asks: string;
  /** What it may be, the recommended one first: `init` proposes that one, and `none` leaves it out. */
  offers?: string[];
  /** Its lines in workspace.yaml. */
  workspace: string;
  /** Its rows of Additional Rules: rule, stage, applies to, leaves, proved by, decided in. */
  rules: string[][];
  /** Its document, and its row in the index of architecture documents. */
  document: string;
  index: string;
  next: string;
}

const ARCH = '[`ARCH-39`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/events.md)';
const VALID = '[`ARCH-41`](https://github.com/openpedd/openpedd-framework/blob/main/spec/foundations/architecture/validation.md)';
export const PIECES: Record<string, Piece> = {
  events: {
    asks: 'Does the product tell people what happens, or do things by itself when something does: notifications, tasks, mails? Adds the events piece (yes or no)',
    workspace: 'events: { emitter: emitEvent }            # the one function that says something happened (ARCH-39)',
    rules: [
      [
        'Every event is written',
        'specify',
        'every',
        "Each thing that happens in what is defined has its row in its module's `events.md`: its trigger, its actor, its subject and its rules",
        'The check `events`: no problem',
        ARCH,
      ],
      [
        'One way to emit it',
        'build',
        'action, job, service',
        'What happens is emitted once, by the function that does it, in the same transaction. No notification, task of the system or email is written anywhere else, and the database refuses it',
        'A test of each event: what its rules say, once, also when it is emitted twice; and one that writes past the engine, refused',
        ARCH,
      ],
      [
        'Every event is emitted',
        'verify',
        'action, job, service',
        'The code emits each event of the development',
        'The list `pedd events --missing`: none of them',
        ARCH,
      ],
    ],
    document: 'events.md',
    index: '| [Events](events.md) | — | How what happens is emitted, and what this project decided about it; the list is in each module |',
    next: 'write what happens in each module, in its `events.md`: /specify asks for it, and `pedd events` lists it',
  },
  validation: {
    asks: 'Which library validates the data that comes in: zod (recommended), valibot, arktype or none',
    offers: ['zod', 'valibot', 'arktype'],
    workspace: 'validation: { library: zod }           # what validates the data that comes in, from a form, the API or the MCP (ARCH-41)',
    rules: [
      [
        'One schema per kind of datum',
        'architect, build',
        'action, write',
        "Each kind of datum has one schema, begun from its table's column and completed by hand; the form, the API and the MCP use that one",
        'A test of each kind with the values that break it',
        VALID,
      ],
      [
        'Checked in the server, whatever the access point',
        'build',
        'action',
        'The action validates what it is given before it does anything, and gives the same error to the UI, the API and the MCP',
        'A test per access point with one wrong value: the same error, and nothing saved',
        VALID,
      ],
    ],
    document: 'validation.md',
    index: '| [Validation](validation.md) | — | The kinds of datum of this product, the schema of each and what it refuses |',
    next: 'write the kinds of datum of the product in `validation.md`, each with its schema',
  },
};

/** The file each piece adds a line to, when the project has it. */
const at = (spec: string) => ({ rules: `${spec}/foundations/architecture/rules.md`, index: `${spec}/foundations/architecture/README.md` });
const HEAD = '| Rule | Stage | Applies to | Leaves | Proved by | Decided in |';

/** The rows a table lacks, at its end; the table itself, under its heading, when the document has none. */
function withRules(text: string, rows: string[][]): string {
  const lines = text.split('\n');
  const head = lines.findIndex((l) => /^\|\s*Rule\s*\|\s*Stage\s*\|\s*Applies to\s*\|/i.test(l));
  const mine = rows.filter((r) => !lines.some((l) => l.startsWith(`| ${r[0]} |`))).map((r) => `| ${r.join(' | ')} |`);
  if (!mine.length) return text;
  if (head < 0) return `${text.trimEnd()}\n\n## Additional Rules\n\n${HEAD}\n|---|---|---|---|---|---|\n${mine.join('\n')}\n`;
  let end = head + 1;
  while (lines[end]?.startsWith('|')) end++;
  lines.splice(end, 0, ...mine);
  return lines.join('\n');
}

const filesUnder = (dir: string, base = ''): string[] =>
  existsSync(dir)
    ? readdirSync(dir)
        .sort()
        .flatMap((n) => (statSync(join(dir, n)).isDirectory() ? filesUnder(join(dir, n), `${base}${n}/`) : [`${base}${n}`]))
    : [];

/**
 * What a piece writes: each file with its text before (null: new) and after. What is already there stays.
 *
 * @param chosen  which of what it offers; the recommended one by default.
 * @param read  the text a path has now, or will have once `init` writes; null when there is none.
 */
export function pieceWrites(
  name: string,
  template: string,
  spec: string,
  read: (path: string) => string | null,
  chosen?: string,
): { path: string; before: string | null; after: string }[] {
  const piece = PIECES[name];
  const out: { path: string; before: string | null; after: string }[] = [];
  const put = (path: string, before: string | null, after: string) => {
    if (after !== before) out.push({ path, before, after });
  };
  const dir = join(template, 'options', name);
  for (const f of filesUnder(dir)) {
    const path = f.replace(/^spec\//, `${spec}/`);
    if (read(path) === null) put(path, null, readFileSync(join(dir, f), 'utf8'));
  }
  const { rules, index } = at(spec);
  const now = read(rules) ?? readFileSync(join(template, 'spec/foundations/architecture/rules.md'), 'utf8');
  put(rules, read(rules), withRules(now, piece.rules));
  const list = read(index);
  if (list && !list.includes(`](${piece.document})`)) {
    const lines = list.split('\n');
    const row = lines.findIndex((l) => l.startsWith('|') && l.includes('](rules.md)'));
    if (row >= 0) {
      lines.splice(row + 1, 0, piece.index);
      put(index, list, lines.join('\n'));
    }
  }
  const ws = read('workspace.yaml');
  const key = piece.workspace.match(/^\w+/)![0];
  const line = chosen && piece.offers ? piece.workspace.replace(`: ${piece.offers[0]} }`, `: ${chosen} }`) : piece.workspace;
  if (ws !== null && !new RegExp(`^${key}:`, 'm').test(ws)) put('workspace.yaml', ws, `${ws.trimEnd()}\n\n${line}\n`);
  return out;
}
