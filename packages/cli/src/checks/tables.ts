// pedd check, `tables`: what the shape of the product's tables leaves open (ARCH-40), and whether what comes in has a
// validator (ARCH-41). It asks, it never decides: every line is a warning, one per question with the tables it names, and
// a table that is right as it is says why in `tables.md`.
import type { SchemaTable, Spec } from '@openpedd/reader';
import { readDoc } from '@openpedd/reader/markdown';
import { plain } from './cells.js';
import type { Check, Context, Finding } from './index.js';

/** The document with a row per table, under the spec's folder. */
export const TABLES = 'foundations/architecture/tables.md';
const NAMED = 5;

/** The words of `Accepted` that settle each question. */
export const QUESTIONS = ['apart', 'typed', 'optional', 'relation', 'index', 'limit'] as const;
type Question = (typeof QUESTIONS)[number];

interface Row {
  line: number;
  open: string[];
  accepted: string;
}

/** The rows of `tables.md`, by table; null when there is no document. */
function rowsOf(model: Spec, path: string): Map<string, Row> | null {
  const found = model.documents.find((d) => d.path === path);
  if (!found) return null;
  const out = new Map<string, Row>();
  for (const t of readDoc(found.path, found.text).tables) {
    const at = (re: RegExp) => t.header.findIndex((h) => re.test(plain(h)));
    const [table, one, apart, pattern, accepted] = [at(/^table$/i), at(/^one row is$/i), at(/^told apart by$/i), at(/^pattern$/i), at(/^accepted$/i)];
    if (table < 0 || one < 0) continue;
    for (const r of t.rows) {
      const cell = (i: number) => (i < 0 ? '' : plain(r.cells[i] ?? '').replace(/^[—–-]$/, ''));
      const open = [
        [one, 'what one row is'],
        [apart, 'what tells it apart'],
        [pattern, 'its pattern'],
      ] as const;
      if (cell(table)) out.set(cell(table), { line: r.line, open: open.filter(([i]) => !cell(i)).map(([, says]) => says), accepted: cell(accepted) });
    }
  }
  return out;
}

/** What each row's own bookkeeping needs: no sign that a table holds two kinds of thing. */
const OWN = /^(id|(created|updated|deleted|deactivated|archived)_(at|by)|version)$/;
/** A number somebody outside gave: of a provider, a tax office, a request. No table of ours holds it. */
const OUTSIDE = /(^|_)(external|tax|provider|stripe|request|trace|session|generation|message|delivery|vault_secret|factor|event)_id$/;

const starts = (index: string[], columns: string[]) => columns.every((c) => index.slice(0, columns.length).includes(c));
const named = (sql: string, column: string) => new RegExp(`(^|[^A-Za-z0-9_])${column}([^A-Za-z0-9_]|$)`).test(sql);

/** What each question finds in a table: nothing, or what to say of it. */
const ASKS: Record<Question, { says: string; of: (t: SchemaTable) => string | null }> = {
  apart: {
    says: 'only an invented number tells a row from another: say what does, or keep one row with how many',
    of: (t) => {
      const key = t.columns.filter((c) => c.key);
      return !key.length || (t.uniques && key.length === 1 && key[0].name === 'id' && !t.uniques.length) ? t.id : null;
    },
  },
  typed: {
    says: 'the record is kept as JSON, so the database checks none of its data: give each its column',
    of: (t) => {
      const json = t.columns.filter(
        (c) => /^jsonb?$/i.test(c.type) && !c.nullable && /^(data|record|payload|body|value|fields|details|attributes)$/.test(c.name),
      );
      return json.length ? `${t.id}.${json[0].name}` : null;
    },
  },
  optional: {
    says: 'more than half of the columns may be empty: what holds for one kind only, or comes from a document, goes apart',
    of: (t) => {
      const said = t.columns.filter((c) => !c.generated && !OWN.test(c.name));
      const empty = said.filter((c) => c.nullable).length;
      return said.length >= 8 && empty * 2 > said.length ? `${t.id} (${empty} of ${said.length})` : null;
    },
  },
  relation: {
    says: 'a column names another row and the database does not check that it exists',
    of: (t) => {
      const held = new Set(t.foreignKeys.flatMap((f) => f.columns));
      const loose = t.columns
        .filter((c) => /_id$/.test(c.name) && !c.key && !c.generated && !OUTSIDE.test(c.name) && !held.has(c.name))
        .map((c) => c.name);
      return loose.length ? `${t.id}.${loose.join('/')}` : null;
    },
  },
  index: {
    says: 'a relation with no index: it slows down as the table grows',
    of: (t) => {
      const bare = t.indexes ? t.foreignKeys.filter((f) => !t.indexes!.some((i) => starts(i, f.columns))) : [];
      return bare.length ? `${t.id} (${bare.length})` : null;
    },
  },
  limit: {
    says: 'an amount with no limit: the database takes one below zero, or one nobody would write',
    of: (t) => {
      const free = t.limits
        ? t.columns.filter((c) => /^(numeric|decimal|real|double)/i.test(c.type) && !t.limits!.some((l) => named(l, c.name)))
        : [];
      return free.length ? `${t.id} (${free.length})` : null;
    },
  },
};

function tablesCheck(model: Spec, { spec, tables, inSql, validator, unread, unreadable, every }: Context) {
  const failures: Finding[] = [];
  const warnings: Finding[] = [];
  const say = (path: string, message: string, line?: number) => warnings.push({ path, line, message });
  const list = (names: string[]) =>
    every || names.length <= NAMED ? names.join(', ') : `${names.slice(0, NAMED).join(', ')} and ${names.length - NAMED} more (--all lists them)`;
  if (unreadable) say('workspace.yaml', unreadable);
  else if (inSql)
    say(inSql, 'the tables are in SQL and `views.data-model` names no ORM that reads them: nothing here is checked until it does (ARCH-33, ARCH-40)');
  if ((tables || inSql || unreadable) && !validator)
    say('workspace.yaml', 'nothing says what validates the data that comes in: `pedd add validation` brings it (ARCH-41)');
  if (!tables) return { failures, warnings };
  if (unread.length)
    say('workspace.yaml', `the tables of ${unread.join(', ')} are not read: name those of the product in \`views.data-model.schemas\` (ARCH-40)`);
  const path = `${spec}/${TABLES}`;
  const rows = rowsOf(model, path) ?? new Map<string, Row>();
  const mine = tables.filter((t) => t.comment !== 'system');
  const without = mine.filter((t) => !rows.has(t.id)).map((t) => t.id);
  if (without.length) say(path, `${without.length} of ${mine.length} tables with the eight questions unanswered: ${list(without)} (ARCH-40)`);
  for (const [name, r] of rows) {
    if (!mine.some((t) => t.id === name)) say(path, `\`${name}\` is no table of the product`, r.line);
    else if (r.open.length) say(path, `\`${name}\` does not say ${r.open.join(', nor ')}`, r.line);
  }
  for (const q of QUESTIONS) {
    const found = mine
      .filter((t) => !new RegExp(`\\b${q}\\b`, 'i').test(rows.get(t.id)?.accepted ?? ''))
      .map(ASKS[q].of)
      .filter((x) => x !== null);
    if (found.length) say(path, `${q} · ${ASKS[q].says}: ${list(found)} (ARCH-40)`);
  }
  return { failures, warnings };
}

export const tables: Check = {
  name: 'tables',
  summary:
    'what the shape of each table leaves open: no row in tables.md, nothing that tells a row apart, no type, index or limit; and no validator (ARCH-40, ARCH-41)',
  run: tablesCheck,
};
