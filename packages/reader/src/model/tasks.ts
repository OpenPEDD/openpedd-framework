// readTasks · readTaskRules · addSteps · writeStep · closeTask: what each task of a development must leave, step by
// step (ARCH-38). A task says what it touches; its steps are OpenPEDD's for that, and the project's Additional Rules.
//
//   ## 1.1 · Filters of the invoices list
//
//   Covers: FR-BIL-03, FR-BIL-03.AC1
//   Touches: screen, write
//
//   | Step | State | Proof |
//   |---|---|---|
//   | Tests | done | FR-BIL-03.AC1 green |
//   | Story per state | missing | |
import type { Doc, DocTable, Text } from '../markdown.js';
import { clean, colOf, readDoc, sectionTables } from '../markdown.js';

/** What a task has to leave, when it touches one of `appliesTo`. */
export interface TaskRule {
  name: string;
  appliesTo: string[];
  /** What the task leaves. */
  asks: string;
  /** How it is proved, in words. */
  provedBy: string;
  /** The command that proves it, when that is all `provedBy` holds. */
  command: string | null;
  /** Whose it is: the framework's, or this project's own. */
  origin: 'OpenPEDD' | 'project';
  /** Where it was decided: an ID, or a document. */
  from: string;
  line?: number;
}
export interface TaskRules {
  rules: TaskRule[];
  /** The framework's steps this project does without, each with its reason. */
  off: { name: string; why: string; line: number }[];
  /** What is wrong in the project's tables. */
  problems: { line: number; message: string }[];
}
/** A step of a task. `settled`: done, or not applicable, with its proof or its reason written. */
export interface TaskStep {
  name: string;
  state: string;
  proof: string;
  settled: boolean;
  /** The rule it comes from; null when only this task has it. */
  rule: TaskRule | null;
  line: number;
}
export interface Task {
  id: string;
  name: string;
  covers: string[];
  touches: string[];
  blockedBy: string[];
  closed: boolean;
  steps: TaskStep[];
  /** The rules that apply to what it touches and are not among its steps. */
  lacks: TaskRule[];
  /** What it says it touches and no rule knows. */
  unknown: string[];
  line: number;
}
export interface TaskList {
  tasks: Task[];
  /** The first task that is open and waits for none, with its first open step (null: it can be closed). */
  next: { task: Task; step: TaskStep | null } | null;
}

/** What a task may touch, and what each means. `every` is said of a rule, never of a task. */
export const TASK_KINDS: Record<string, string> = {
  screen: 'Something a person sees',
  write: 'Something a person changes from a screen',
  action: 'Something a role may do: a route, an endpoint, a tool of an agent',
  data: 'A table, a column, a migration',
  service: 'An outside service',
  job: 'Something that runs with nobody waiting',
  none: 'None of these',
};

const rule = (name: string, appliesTo: string, asks: string, provedBy: string, from: string): TaskRule => ({
  name,
  appliesTo: [appliesTo],
  asks,
  provedBy,
  command: null,
  origin: 'OpenPEDD',
  from,
});

/** The framework's steps, in the order they are done (ARCH-38). */
export const TASK_RULES: TaskRule[] = [
  rule('Migration', 'data', 'It goes forward, and works with the code before it and after it', 'It runs on a copy of the data', 'ARCH-08'),
  rule(
    'Access to the data',
    'data',
    'Each new table has its access rule, and its entity its fields and states',
    'A test per role that reaches it',
    'ARCH-10',
  ),
  rule('Permissions', 'action', 'The server decides who may do it, not the screen', 'A test allowed and one denied, per role', 'ARCH-10'),
  rule('Valid data', 'action', 'Everything that comes in is checked and has a limit', 'A test with wrong data', 'ARCH-14'),
  rule(
    'Service failure',
    'service',
    'It says what happens when the service is slow, fails or answers twice',
    "A test for each, on the provider's sandbox",
    'ARCH-10',
  ),
  rule('Repeated and cut runs', 'job', 'Run twice, or cut in the middle, it leaves the same result', 'A test of each', 'ARCH-10'),
  rule('Tests', 'every', "The task's locked tests pass", 'The tests, green', 'ARCH-10'),
  rule('Catalog pieces', 'screen', 'It is made of the catalog, with nothing alike built apart', 'scan-pieces: nothing new', 'RULE-33'),
  rule(
    'Every state',
    'screen',
    'Loading as a skeleton of its size, empty, error, no permission and the rest it can reach',
    'The sweep, state by state',
    'RULE-32',
  ),
  rule(
    'Story per state',
    'screen',
    'Each piece it adds or changes has a story for each state, and every story opens',
    "The catalog's own check",
    'RULE-33',
  ),
  rule(
    'Answer of each change',
    'write',
    'It shows at once when the result is known; if it fails, it goes back and keeps what was typed',
    'A test where the write fails',
    'RULE-34',
  ),
  rule('Two people at once', 'write', "Nobody's change is overwritten in silence", 'A test with an old version', 'RULE-41'),
  rule('Phone', 'screen', 'It fits and is used with a finger', 'The sweep at the smallest width', 'RULE-46'),
  rule(
    'Accessibility',
    'screen',
    'It is used by keyboard, and a screen reader says what is there',
    'axe with nothing serious, and a walk by keyboard',
    'RULE-32',
  ),
  rule('Texts', 'screen', 'No text written in the code, and every key in every language', "The project's check of keys", 'ARCH-10'),
  rule('Project checks', 'every', 'Lint, types and what the pipeline runs', 'The pipeline, on what it touched', 'ARCH-11'),
  rule(
    'Definition up to date',
    'every',
    'What changed, and each new word, state or permission, is written where it belongs',
    "The commit's Spec section",
    'RULE-10',
  ),
];

const key = (s: string) => clean(s).toLowerCase();
const blank = (s: string) => clean(s).replace(/^[—–-]$/, '');
const list = (s: string) =>
  clean(s)
    .split(/[,·]/)
    .map((x) => x.trim())
    .filter(Boolean);
const onlyCode = (cell: string) => cell.trim().match(/^`([^`]+)`$/)?.[1] ?? null;
const under = (d: Doc, re: RegExp): DocTable[] => d.headings.filter((h) => re.test(h.text)).flatMap((h) => sectionTables(d, h));

/**
 * The rules a task of this project follows: OpenPEDD's, and those of `## Additional Rules` of its `Architecture Rules`.
 * A row with the name of one of OpenPEDD's changes the cells it fills; `## Steps switched off` takes one out, with its reason.
 */
export function readTaskRules(text: Text): TaskRules {
  const doc = readDoc('', (text || '').replace(/\r\n/g, '\n'));
  const rules = TASK_RULES.map((r) => ({ ...r }));
  const off: TaskRules['off'] = [];
  const problems: TaskRules['problems'] = [];
  const seen = new Set<string>();
  for (const t of under(doc, /^additional rules$/i)) {
    const at = {
      name: colOf(t.header, /^rule$/i),
      applies: colOf(t.header, /^applies to$/i),
      asks: colOf(t.header, /^the task leaves$/i),
      proof: colOf(t.header, /^proved by$/i),
      from: colOf(t.header, /^decided in$/i),
    };
    if (at.name < 0 || at.applies < 0) continue;
    for (const r of t.rows) {
      const cell = (i: number) => (i < 0 ? '' : (r.cells[i] ?? ''));
      const name = clean(cell(at.name));
      if (!name) continue;
      if (seen.has(key(name))) {
        problems.push({ line: r.line, message: `"${name}" is written twice` });
        continue;
      }
      seen.add(key(name));
      const known = rules.find((x) => key(x.name) === key(name));
      const provedBy = blank(cell(at.proof));
      const wrote = {
        ...(blank(cell(at.applies)) ? { appliesTo: list(cell(at.applies)).map((k) => k.toLowerCase()) } : {}),
        ...(blank(cell(at.asks)) ? { asks: clean(cell(at.asks)) } : {}),
        ...(provedBy ? { provedBy, command: onlyCode(cell(at.proof)) } : {}),
      };
      if (known) {
        Object.assign(known, wrote, { line: r.line });
        continue;
      }
      const lacks = [
        ['Applies to', wrote.appliesTo],
        ['The task leaves', wrote.asks],
        ['Proved by', provedBy],
      ].flatMap(([column, v]) => (v ? [] : [String(column)]));
      if (lacks.length) problems.push({ line: r.line, message: `"${name}" does not say \`${lacks.join('`, `')}\`` });
      // Before the two that end a task.
      rules.splice(rules.length - 2, 0, {
        name,
        appliesTo: wrote.appliesTo ?? [],
        asks: wrote.asks ?? '',
        provedBy,
        command: wrote.command ?? null,
        origin: 'project',
        from: blank(cell(at.from)),
        line: r.line,
      });
    }
  }
  for (const t of under(doc, /^steps switched off$/i))
    for (const r of t.rows) {
      const name = clean(r.cells[0]);
      if (!name) continue;
      const why = blank(r.cells[1] ?? '');
      const at = rules.findIndex((x) => key(x.name) === key(name));
      if (at < 0) problems.push({ line: r.line, message: `"${name}" is no step: nothing to switch off` });
      else if (!why) problems.push({ line: r.line, message: `"${name}" is switched off with no reason: it still applies` });
      else {
        rules.splice(at, 1);
        off.push({ name, why, line: r.line });
      }
    }
  return { rules, off, problems };
}

const TITLE = /^`?([A-Za-z]?\d+(?:\.\d+)*[a-z]?)`?\s*·\s*(.+)$/;
const SETTLED = ['done', 'not applicable'];

/** The tasks of a development, from the text of its `tasks.md`; null when it lists none. */
export function readTasks(text: Text, { rules }: TaskRules = readTaskRules('')): TaskList | null {
  const doc = readDoc('', (text || '').replace(/\r\n/g, '\n'));
  const kinds = new Set([...Object.keys(TASK_KINDS), ...rules.flatMap((r) => r.appliesTo)].filter((k) => k !== 'every'));
  const heads = doc.headings.filter((h) => h.level === 2 && TITLE.test(h.text));
  if (!heads.length) return null;
  const tasks = heads.map((h): Task => {
    const [, id, name] = h.text.match(TITLE)!;
    const end = doc.headings.find((x) => x.line > h.line && x.level <= 2)?.line ?? doc.lines.length + 1;
    const field = (re: RegExp) => {
      const l = doc.lines.slice(h.line, end - 1).find((x) => re.test(x));
      return l ? l.slice(l.indexOf(':') + 1) : '';
    };
    const touches = list(field(/^Touches:/i)).map((k) => k.toLowerCase());
    const steps = sectionTables(doc, h).flatMap((t) => {
      const at = [colOf(t.header, /^step$/i), colOf(t.header, /^state$/i), colOf(t.header, /^proof$/i)];
      if (at[0] < 0 || at[1] < 0) return [];
      return t.rows.flatMap((r): TaskStep[] => {
        const step = clean(r.cells[at[0]]);
        if (!step) return [];
        const state = key(r.cells[at[1]] ?? '') || 'missing';
        const proof = blank(r.cells[at[2]] ?? '');
        return [
          {
            name: step,
            state,
            proof,
            settled: SETTLED.includes(state) && !!proof,
            rule: rules.find((x) => key(x.name) === key(step)) ?? null,
            line: r.line,
          },
        ];
      });
    });
    const has = new Set(steps.map((s) => key(s.name)));
    return {
      id,
      name: clean(name),
      covers: list(field(/^Covers:/i)),
      touches,
      blockedBy: list(field(/^Blocked by:/i)).filter((x) => !/^(none|[—–-])$/i.test(x)),
      closed: key(field(/^Status:/i)) === 'closed',
      steps,
      lacks: rules.filter((r) => r.appliesTo.some((k) => k === 'every' || touches.includes(k)) && !has.has(key(r.name))),
      unknown: touches.filter((k) => !kinds.has(k)),
      line: h.line,
    };
  });
  const open = new Set(tasks.filter((t) => !t.closed).map((t) => t.id));
  const task = tasks.find((t) => !t.closed && !t.blockedBy.some((b) => open.has(b)));
  return { tasks, next: task ? { task, step: task.steps.find((s) => !s.settled) ?? null } : null };
}

const inCell = (s: string) => s.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|');
const row = (...cells: string[]) => `| ${cells.map(inCell).join(' | ')} |`.replace(/ {2}\|/g, ' |');
/** Edits the lines of a text, and gives it back with its own line endings. */
function edit(text: string, change: (lines: string[]) => void): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  change(lines);
  return lines.join(text.includes('\r\n') ? '\r\n' : '\n');
}
/** The task's `Status: closed` line, out. */
function reopen(lines: string[], t: Task): void {
  for (let i = t.line; i < lines.length && !/^#{1,2}\s/.test(lines[i]); i++)
    if (/^Status:/i.test(lines[i])) {
      lines.splice(i, 1);
      return;
    }
}

/**
 * The same text with each task's steps: those that apply to what it touches and it lacks, `missing`, in the order they
 * are done. What is written stays. A closed task that lacks one opens again.
 */
export function addSteps(text: string, rules: TaskRules = readTaskRules('')): string {
  const read = readTasks(text, rules);
  if (!read) return text;
  return edit(text, (lines) => {
    // From the last task up, so the lines above keep their number.
    for (const t of [...read.tasks].reverse()) {
      if (!t.lacks.length) continue;
      const rows = t.lacks.map((r) => row(r.name, 'missing', ''));
      const last = t.steps.at(-1);
      if (last) lines.splice(last.line, 0, ...rows);
      else {
        const header = lines.findIndex((l, i) => i >= t.line && /^\|\s*Step\s*\|\s*State\s*\|/i.test(l));
        const next = lines.findIndex((l, i) => i >= t.line && /^#{1,2}\s/.test(l));
        if (header >= 0 && (next < 0 || header < next)) lines.splice(header + 2, 0, ...rows);
        else {
          let end = next < 0 ? lines.length : next;
          while (end > t.line && !lines[end - 1].trim()) end--;
          lines.splice(end, next < 0 ? lines.length - end : 0, '', '| Step | State | Proof |', '|---|---|---|', ...rows, ...(next < 0 ? [''] : []));
        }
      }
      if (t.closed) reopen(lines, t);
    }
  });
}

/** The same text with a step of a task in another state, with its proof or its reason. */
export function writeStep(text: string, task: string, step: string, state: string, proof: string): string {
  const s = readTasks(text)
    ?.tasks.find((t) => t.id === task)
    ?.steps.find((x) => key(x.name) === key(step));
  if (!s) return text;
  return edit(text, (lines) => {
    lines[s.line - 1] = row(s.name, state, proof);
  });
}

/** The same text with a task closed. Whoever calls it has seen that no step is open. */
export function closeTask(text: string, task: string): string {
  const t = readTasks(text)?.tasks.find((x) => x.id === task);
  if (!t || t.closed) return text;
  return edit(text, (lines) => {
    let at = t.line;
    for (let i = t.line; i < lines.length && !/^[#|]/.test(lines[i]); i++) if (/^(Covers|Touches|Blocked by):/i.test(lines[i])) at = i + 1;
    lines.splice(at, 0, ...(at === t.line ? ['', 'Status: closed'] : ['Status: closed']));
  });
}
