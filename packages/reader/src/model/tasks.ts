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
//
// A rule of the project says the stage it belongs to. Those of `build` go to each task; those of any other stage, to its
// section of `stages.md`, `## design`, written and settled the same way.
import type { Doc, DocTable, Text } from '../markdown.js';
import { clean, colOf, readDoc, sectionTables } from '../markdown.js';

/** What a task has to leave, when it touches one of `appliesTo`. */
export interface TaskRule {
  name: string;
  /** The stages of the cycle that have to keep it. */
  stages: string[];
  appliesTo: string[];
  /** What the task, or the stage, leaves. */
  asks: string;
  /** How it is proved, in words. */
  provedBy: string;
  /** The command that proves it, when that is all `provedBy` holds. */
  command: string | null;
  /** Whose it is: the framework's, or this project's own. */
  origin: 'OpenPEDD' | 'project';
  /** Where it was decided: an ID, or a document. */
  from: string;
  /** The document that explains it, as the rule links it: null when its row says it all. */
  guide: string | null;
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

/** The stages of the cycle, in their order: when a rule is kept. */
export const CYCLE_STAGES = ['specify', 'architect', 'design', 'build-tests', 'build', 'verify', 'publish', 'measure'];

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
  stages: ['build'],
  appliesTo: appliesTo.split(', '),
  asks,
  provedBy,
  command: null,
  origin: 'OpenPEDD',
  from,
  guide: null,
});

/** The framework's steps, in the order they are done (ARCH-38). */
export const TASK_RULES: TaskRule[] = [
  rule(
    'Written first',
    'screen, write, action, job',
    'Before its code: the part of the flow it changes, and what leaves each of those steps, an alternative or an exception for each what-if that applies',
    'The PRD and its flow, by path; the check written: nothing new',
    'DEC-87',
  ),
  rule(
    'Shape of the table',
    'data',
    'Each table it adds or changes has its row in tables.md: what one row is, what tells it apart, its pattern',
    'The check tables: nothing new',
    'ARCH-40',
  ),
  rule('Migration', 'data', 'It goes forward, and works with the code before it and after it', 'It runs on a copy of the data', 'ARCH-08'),
  rule(
    'Access to the data',
    'data',
    'Each new table has its access rule, and its entity its fields and states',
    'A test per role that reaches it',
    'ARCH-10',
  ),
  rule('Permissions', 'action', 'The server decides who may do it, not the screen', 'A test allowed and one denied, per role', 'ARCH-10'),
  rule(
    'Valid data',
    'action',
    'Everything that comes in is checked on the server, by the one schema of its kind of datum, and has a limit',
    'A test of each kind with the values that break it, and one per access point',
    'ARCH-41',
  ),
  rule(
    'Thousands of rows',
    'data, action',
    'What it reads arrives whole or fails, its totals are those of the list, and it answers in its time',
    'A test with more rows than each tool in the way lets through',
    'ARCH-10',
  ),
  rule(
    'Whole, once, only that',
    'action, job',
    'It is saved whole or not at all, once though it is sent twice, and changes only what was asked',
    'A test twice in a row, one at the same time, and one cut in the middle',
    'ARCH-43',
  ),
  rule(
    'Only what they may see',
    'data, action',
    'What arrives has no field the role may not see, nor one it is worked out from',
    'A test per role that looks at what arrived',
    'ARCH-44',
  ),
  rule(
    'The way back',
    'action',
    'What it does can be undone or corrected, and leaves it as it was; or it says it cannot',
    'A test that does it and goes back',
    'ARCH-45',
  ),
  rule(
    'Fails in sight',
    'action, service, job',
    'What fails leaves its trace, and the person reads what to do',
    'A test that makes it fail',
    'ARCH-45',
  ),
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
  rule(
    'Paths and tests',
    'screen, write, action, job',
    'Each alternative and exception has its test, and each case a test tries is a path of the flow',
    'A count: the paths of the flow, and the test of each',
    'DEC-87',
  ),
  rule('Project checks', 'every', 'Lint, types and what the pipeline runs', 'The pipeline, on what it touched', 'ARCH-11'),
  rule(
    'Definition up to date',
    'every',
    'What changed, and each new word, state or permission, is written where it belongs',
    'The documents changed, by path or by ID; the check written',
    'RULE-10',
  ),
];

/** A backslash of a step's cell, as it was before `inCell`; the reader of tables gives the pipes back. */
const unescaped = (s: string) => s.replace(/\\\\/g, '\\');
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
      stage: colOf(t.header, /^stage$/i),
      applies: colOf(t.header, /^applies to$/i),
      asks: colOf(t.header, /^leaves$/i),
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
      const stages = list(cell(at.stage)).map((k) => k.toLowerCase());
      const guide = cell(at.name).match(/\]\(([^)\s]+)\)/)?.[1] ?? null;
      const odd = stages.filter((s) => !CYCLE_STAGES.includes(s));
      if (odd.length) problems.push({ line: r.line, message: `"${name}": ${odd.join(', ')} is no stage: ${CYCLE_STAGES.join(', ')}` });
      const wrote = {
        ...(blank(cell(at.applies)) ? { appliesTo: list(cell(at.applies)).map((k) => k.toLowerCase()) } : {}),
        ...(blank(cell(at.asks)) ? { asks: clean(cell(at.asks)) } : {}),
        ...(provedBy ? { provedBy, command: onlyCode(cell(at.proof)) } : {}),
      };
      if (known) {
        // Ours always stay in the task: a project may ask them of another stage too.
        Object.assign(known, wrote, { stages: [...new Set([...known.stages, ...stages])], guide, line: r.line });
        continue;
      }
      const lacks = [
        ['Stage', stages.length],
        ['Applies to', wrote.appliesTo],
        ['Leaves', wrote.asks],
        ['Proved by', provedBy],
      ].flatMap(([column, v]) => (v ? [] : [String(column)]));
      if (lacks.length) problems.push({ line: r.line, message: `"${name}" does not say \`${lacks.join('`, `')}\`` });
      // Before the two that end a task.
      rules.splice(rules.length - 2, 0, {
        name,
        stages,
        appliesTo: wrote.appliesTo ?? [],
        asks: wrote.asks ?? '',
        provedBy,
        command: wrote.command ?? null,
        origin: 'project',
        from: blank(cell(at.from)),
        guide,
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
/** What a heading opens: a task, `1.1 · Name`, or a stage, by its name. */
const opens = (text: string): { id: string; name: string; stage: string } | null => {
  const task = text.match(TITLE);
  if (task) return { id: task[1], name: clean(task[2]), stage: 'build' };
  const stage = key(text);
  return CYCLE_STAGES.includes(stage) && stage !== 'build' ? { id: stage, name: stage, stage } : null;
};

/** Every task and every stage a text opens, with its steps. */
function readAll(text: Text, { rules }: TaskRules): Task[] {
  const doc = readDoc('', (text || '').replace(/\r\n/g, '\n'));
  const kinds = new Set([...Object.keys(TASK_KINDS), ...rules.flatMap((r) => r.appliesTo)].filter((k) => k !== 'every'));
  const heads = doc.headings.filter((h) => h.level === 2 && opens(h.text));
  return heads.map((h): Task => {
    const { id, name, stage } = opens(h.text)!;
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
        const step = unescaped(clean(r.cells[at[0]]));
        if (!step) return [];
        const state = key(r.cells[at[1]] ?? '') || 'missing';
        const proof = unescaped(blank(r.cells[at[2]] ?? ''));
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
      name,
      covers: list(field(/^Covers:/i)),
      touches,
      blockedBy: list(field(/^Blocked by:/i)).filter((x) => !/^(none|[—–-])$/i.test(x)),
      closed: key(field(/^Status:/i)) === 'closed',
      steps,
      lacks: rules.filter((r) => r.stages.includes(stage) && r.appliesTo.some((k) => k === 'every' || touches.includes(k)) && !has.has(key(r.name))),
      unknown: touches.filter((k) => !kinds.has(k)),
      line: h.line,
    };
  });
}

/** What each stage of a development must leave, from the text of its `stages.md`: a stage is read as a task, its `id` its name. */
export const readStageSteps = (text: Text, rules: TaskRules = readTaskRules('')): Task[] =>
  readAll(text, rules).filter((t) => CYCLE_STAGES.includes(t.id));

/** The tasks of a development, from the text of its `tasks.md`; null when it lists none. */
export function readTasks(text: Text, rules: TaskRules = readTaskRules('')): TaskList | null {
  const tasks = readAll(text, rules).filter((t) => !CYCLE_STAGES.includes(t.id));
  if (!tasks.length) return null;
  const open = new Set(tasks.filter((t) => !t.closed).map((t) => t.id));
  const task = tasks.find((t) => !t.closed && !t.blockedBy.some((b) => open.has(b)));
  return { tasks, next: task ? { task, step: task.steps.find((s) => !s.settled) ?? null } : null };
}

const inCell = (s: string) => s.replace(/\s*\n\s*/g, ' ').replace(/[\\|]/g, '\\$&');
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
 * The same text with the steps of each task, and of each stage: those that apply to what it touches and it lacks, `missing`, in the order they
 * are done. What is written stays. A closed task that lacks one opens again.
 */
export function addSteps(text: string, rules: TaskRules = readTaskRules('')): string {
  const read = readAll(text, rules);
  if (!read.length) return text;
  return edit(text, (lines) => {
    // From the last task up, so the lines above keep their number.
    for (const t of [...read].reverse()) {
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
  const s = readAll(text, readTaskRules(''))
    .find((t) => t.id === task)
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
