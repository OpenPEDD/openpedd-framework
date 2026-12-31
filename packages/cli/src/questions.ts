// The questions of the product (ARCH-46): the list is the table of the framework's own document, so there is one, and the
// project's sheet has a row for each with its answer and its proof.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readDoc } from '@openpedd/reader/markdown';
import { plain } from './checks/cells.js';
import { PeddError } from './lib/errors.js';
import { libraryDir } from './library.js';

/** The document, in the framework and, under the spec's folder, in each project. */
export const SHEET = 'foundations/architecture/product-questions.md';
/** What a gap costs, the worst first. */
export const COSTS = ['data', 'money', 'access', 'stop'] as const;
/** What was seen outside the code is looked at again after this. */
const GOOD_FOR_DAYS = 183;

export interface Question {
  key: string;
  /** The what-if it comes from, 1 to 8. */
  whatIf: number;
  asks: string;
  askedIn: string;
  costs: (typeof COSTS)[number];
  seenIn: string;
}
export type State = 'missing' | 'partly' | 'open' | 'unproved' | 'old' | 'answered' | 'not applicable';
export interface Answered extends Question {
  state: State;
  answer: string;
  proof: string;
  line?: number;
  /** What the state is for, in words. */
  why?: string;
}

/** Every table with these columns, as rows by column; the pipe of a cell stays in it. */
function rowsWith(path: string, text: string, columns: string[]): { line: number; cell: (c: string) => string }[] {
  return readDoc(path, text).tables.flatMap((t) => {
    const at = columns.map((c) => t.header.findIndex((h) => plain(h).toLowerCase() === c));
    if (at.some((i) => i < 0)) return [];
    return t.rows.map((r) => ({ line: r.line, cell: (c: string) => (r.cells[at[columns.indexOf(c)]] ?? '').trim() }));
  });
}
const keyOf = (cell: string) => cell.replace(/`/g, '').trim();

/** What the framework asks of a product, in its order. */
export function questions(dir = libraryDir()): Question[] {
  const path = join(dir, SHEET.replace(/^foundations\//, ''));
  const found = rowsWith(path, readFileSync(path, 'utf8'), ['#', 'key', 'question', 'asked in', 'costs', 'seen in']).map(({ cell }) => ({
    key: keyOf(cell('key')),
    whatIf: Number(cell('#')),
    asks: cell('question'),
    askedIn: keyOf(cell('asked in')),
    costs: cell('costs') as Question['costs'],
    seenIn: cell('seen in'),
  }));
  if (!found.length) throw new PeddError('this pedd carries no questions of the product: reinstall @openpedd/cli', 3);
  return found;
}

const NOTHING = /^[—–-]?$/;
/** A path in backticks: with a folder or an extension, and no space, so a command is not taken for one. */
const paths = (proof: string) =>
  [...proof.matchAll(/`([^`\s]+)`/g)].map((m) => m[1].replace(/(:\d+(-\d+)?|#.*)$/, '')).filter((p) => /^[\w.@()[\]-]+(\/[\w.@()[\]-]+)+$/.test(p));

function stateOf(answer: string, proof: string, root: string, now: Date): { state: State; why?: string } {
  if (NOTHING.test(answer)) return { state: 'open', why: 'it has no answer' };
  const said = answer.match(/^(partly|missing|does not apply)\b[\s:.—–-]*(.*)$/is);
  const word = said?.[1].toLowerCase();
  if (said && !said[2].trim()) return { state: 'open', why: `it says *${word}* and not ${word === 'does not apply' ? 'why' : 'what'}` };
  if (word === 'missing' || word === 'partly') return { state: word, why: said![2].trim() };
  if (word) return { state: 'not applicable', why: said![2].trim() };
  if (NOTHING.test(proof)) return { state: 'unproved', why: 'it does not say where that is seen' };
  if (/^outside\b/i.test(proof)) {
    const day = proof.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0];
    if (!day || Number.isNaN(Date.parse(day))) return { state: 'unproved', why: 'it was seen outside, and does not say which day' };
    if (now.getTime() - Date.parse(day) > GOOD_FOR_DAYS * 86_400_000) return { state: 'old', why: `it was last looked at on ${day}` };
    return { state: 'answered' };
  }
  const gone = paths(proof).filter((p) => !existsSync(join(root, p)));
  return gone.length ? { state: 'unproved', why: `${gone.join(', ')} is not there` } : { state: 'answered' };
}

export interface Sheet {
  /** Null: there is no sheet, or no table of answers in it. */
  rows: Answered[] | null;
  /** Keys of the sheet the framework does not ask, each with its line: the project's own. */
  own: { key: string; line: number }[];
}

/** What is asked when nobody answered yet. */
export const unanswered = (list = questions()): Answered[] => list.map((q) => ({ ...q, state: 'open', answer: '', proof: '' }));

/** The sheet against the list: every question has a state, also one a new version asks and the sheet lacks. */
export function readSheet(root: string, spec: string, text: string | null, list = questions(), now = new Date()): Sheet {
  // The framework's own document lives at the same path, and has the questions with no answers.
  const written = rowsWith(`${spec}/${SHEET}`, text ?? '', ['key', 'question', 'answer', 'proof']);
  if (!written.length) return { rows: null, own: [] };
  const held = new Map(written.map((r) => [keyOf(r.cell('key')), r]));
  const rows = list.map((q): Answered => {
    const r = held.get(q.key);
    if (!r) return { ...q, state: 'open', answer: '', proof: '', why: 'the sheet does not have it' };
    const [answer, proof] = [r.cell('answer'), r.cell('proof')];
    return { ...q, answer, proof, line: r.line, ...stateOf(answer, proof, root, now) };
  });
  const own = [...held].filter(([k]) => k && !list.some((q) => q.key === k)).map(([key, r]) => ({ key, line: r.line }));
  return { rows, own };
}

/** The sheet with a row for each question it lacks, after the last one; what is written stays. */
export function withQuestions(text: string, list = questions()): string {
  const held = new Set(rowsWith(SHEET, text, ['key', 'question', 'answer', 'proof']).map((r) => keyOf(r.cell('key'))));
  const lacks = list.filter((q) => !held.has(q.key)).map((q) => `| \`${q.key}\` | ${q.asks} | | |`);
  if (!lacks.length) return text;
  const lines = text.split('\n');
  const head = lines.findIndex((l) => /^\|\s*Key\s*\|\s*Question\s*\|\s*Answer\s*\|\s*Proof\s*\|/i.test(l));
  if (head < 0) return `${text.trimEnd()}\n\n| Key | Question | Answer | Proof |\n|---|---|---|---|\n${lacks.join('\n')}\n`;
  let end = head + 1;
  while (lines[end]?.startsWith('|')) end++;
  lines.splice(end, 0, ...lacks);
  return lines.join('\n');
}

/** The worst first; within one cost, in the order they are asked. */
export const byCost = (rows: Answered[]) => [...rows].sort((a, b) => COSTS.indexOf(a.costs) - COSTS.indexOf(b.costs));
