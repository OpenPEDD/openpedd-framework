// readEvents · timingOf · emittedEvents: what happens in a product and what each thing causes, read from the `events.md` of
// each module; and which of them the code emits (ARCH-39, DEC-82). A product with none has no events.
//
//   | ID | Event | Trigger | Actor | Subject |
//   |---|---|---|---|---|
//   | `EVT-01` | `invoice.sent` | An invoice is sent | billing | invoice |
//
//   | Event | Condition | Action | Template | Recipient | Timing | Completed by | Cancelled by |
//   |---|---|---|---|---|---|---|---|
//   | `EVT-01` | invoice.undated | create_task | Ask for the date | billing | 1 business day | `invoice.dated` | `invoice.voided` |
import type { DocTable } from '../markdown.js';
import { clean, code, colOf, readDoc } from '../markdown.js';
import type { Spec } from './spec.js';

/** What a rule may do: a closed list, one engine for all (ARCH-39). */
export const EVENT_ACTIONS: Record<string, string> = {
  log_activity: 'A line in the history of its subject',
  create_task: 'Something a person has to do, until an event completes it',
  send_notification: 'A notification to a person, in the product',
  send_email: 'An email to a person',
  call_integration: 'A message to another system',
  run_action: 'An action of the product',
  track_metric: 'A measure for the metrics',
};

/** When a rule acts, read from its cell. */
export type Timing =
  | { at: 'immediate' | 'daily_digest' | 'month_end' }
  /** Days after the event, today being 0. More than one: once in each. */
  | { days: number[] }
  | { businessDays: number[] }
  | { monthDays: number[] }
  /** A date only the event knows, by its name; `before`, business days earlier. */
  | { on: string; before?: number };

/** The timing a cell says, or null when it is not one of the forms. */
export function timingOf(text: string): Timing | null {
  const t = text.trim();
  if (t === 'immediate' || t === 'daily_digest' || t === 'month_end') return { at: t };
  if (t === 'same_day') return { days: [0] };
  const list = (s: string): number[] => s.split(',').map(Number);
  let m = t.match(/^(\d+(?:, \d+)*) (business )?days?$/);
  if (m) return m[2] ? { businessDays: list(m[1]!) } : { days: list(m[1]!) };
  m = t.match(/^month days? (\d+(?:, \d+)*)$/);
  if (m) return list(m[1]!).every((n) => n >= 1 && n <= 28) ? { monthDays: list(m[1]!) } : null;
  m = t.match(/^(?:(\d+) business days? before|on) \{([a-z][a-z0-9_]*)\}$/);
  if (m) return m[1] ? { on: m[2]!, before: Number(m[1]) } : { on: m[2]! };
  return null;
}

/** One thing an event causes: if its condition holds, its action. */
export interface EventRule {
  condition: string;
  action: string;
  template: string;
  recipient: string;
  timing: string;
  /** For a task: the events that complete it. Empty, with `manual`, when a person marks it. */
  completedBy: string[];
  manual: boolean;
  /** For a task, or an email that waits for its day: the events that make it no longer needed. */
  cancelledBy: string[];
  line: number;
}
/** One thing that happens. */
export interface EventDefinition {
  id: string;
  event: string;
  trigger: string;
  actor: string;
  subject: string;
  module: string;
  path: string;
  line: number;
  rules: EventRule[];
}
export interface ProductEvents {
  events: EventDefinition[];
  problems: { path: string; line: number; message: string }[];
}

const FILE = /\/modules\/([\w-]+)\/events(?:-[\w-]+)?\.md$/;
const KEY = /^[a-z][a-z0-9_-]*(?:\.[a-z0-9_-]+)+$/;
const PEOPLE = ['create_task', 'send_notification', 'send_email'];
const cell = (cells: string[], i: number): string => (i < 0 ? '' : clean(cells[i] ?? '').replace(/^[—-]$/, ''));
const cols = (t: DocTable, ...names: string[]): number[] => names.map((n) => colOf(t.header, new RegExp(`^${n}$`, 'i')));

/** Every event of a spec, in the order written, each with its rules. */
export function readEvents(model: Spec): ProductEvents {
  const events: EventDefinition[] = [];
  const problems: ProductEvents['problems'] = [];
  const byId = new Map<string, EventDefinition>();
  const byKey = new Map<string, EventDefinition>();
  const docs = model.documents
    .flatMap((d) => {
      const module = d.path.match(FILE)?.[1];
      return module ? [{ module, doc: readDoc(d.path, d.text) }] : [];
    })
    .sort((a, b) => (a.doc.path < b.doc.path ? -1 : 1));
  for (const { module, doc } of docs)
    for (const t of doc.tables) {
      const [id, key, trigger, actor, subject, action] = cols(t, 'id', 'event', 'trigger', 'actor', 'subject', 'action');
      if (key < 0 || action >= 0) continue;
      if (id < 0) {
        // A table of rules with no Action would be read as nothing, and what it causes lost without a word.
        if (t.rows[0])
          problems.push({ path: doc.path, line: t.rows[0].line, message: 'a table of events has neither `ID` nor `Action`: it is not read' });
        continue;
      }
      for (const r of t.rows) {
        const e: EventDefinition = {
          id: cell(r.cells, id),
          event: cell(r.cells, key),
          trigger: cell(r.cells, trigger),
          actor: cell(r.cells, actor),
          subject: cell(r.cells, subject),
          module,
          path: doc.path,
          line: r.line,
          rules: [],
        };
        const bad = (message: string) => problems.push({ path: doc.path, line: r.line, message: `${e.id || e.event || 'a row'}: ${message}` });
        if (!/^EVT-\d+$/.test(e.id)) bad('its ID is not `EVT-nn`');
        if (!KEY.test(e.event)) bad(`"${e.event}" is no name of an event: write \`thing.done\``);
        if (!e.trigger) bad('it has no trigger: when it happens');
        if (!e.actor) bad('it has no actor: who makes it happen');
        if (!e.subject) bad('it has no subject: what it is of');
        for (const [same, map] of [
          [e.id, byId],
          [e.event, byKey],
        ] as const) {
          const other = map.get(same);
          if (same && other) bad(`\`${same}\` is already in ${other.path}:${other.line}`);
          else map.set(same, e);
        }
        events.push(e);
      }
    }
  for (const { doc } of docs)
    for (const t of doc.tables) {
      const [event, condition, action, template, recipient, timing, completed, cancelled] = cols(
        t,
        'event',
        'condition',
        'action',
        'template',
        'recipient',
        'timing',
        'completed by',
        'cancelled by',
      );
      if (event < 0 || action < 0) continue;
      for (const r of t.rows) {
        const name = cell(r.cells, event);
        const e = byId.get(name) ?? byKey.get(name);
        const bad = (message: string) => problems.push({ path: doc.path, line: r.line, message: `${name || 'a row'}: ${message}` });
        if (!e) {
          bad('it has a rule, and is no event of the list');
          continue;
        }
        const x: EventRule = {
          condition: cell(r.cells, condition),
          action: cell(r.cells, action),
          template: cell(r.cells, template),
          recipient: cell(r.cells, recipient),
          timing: cell(r.cells, timing),
          completedBy: code(completed < 0 ? '' : r.cells[completed]),
          manual: cell(r.cells, completed).toLowerCase() === 'manual',
          cancelledBy: code(cancelled < 0 ? '' : r.cells[cancelled]),
          line: r.line,
        };
        const task = x.action === 'create_task';
        const when = timingOf(x.timing);
        if (!(x.action in EVENT_ACTIONS)) bad(`"${x.action}" is no action: ${Object.keys(EVENT_ACTIONS).join(', ')}`);
        if (!x.template) bad(`its ${x.action} has no template`);
        if ([...PEOPLE, 'call_integration'].includes(x.action) && !x.recipient) bad(`its ${x.action} has no recipient`);
        if (PEOPLE.includes(x.action) && !x.timing) bad(`its ${x.action} has no timing`);
        else if (x.timing && !when)
          bad(`"${x.timing}" is no timing: immediate, daily_digest, same_day, 2 business days, 7 days, month day 5, month_end or on {date}`);
        else if (when && 'at' in when && when.at !== 'month_end' && task) bad(`a task is due on a day, not \`${x.timing}\``);
        else if (x.action === 'send_notification' && when && !('at' in when && when.at !== 'month_end'))
          bad('a notification is sent `immediate` or in the `daily_digest`');
        if (task && !x.completedBy.length && !x.manual) bad('its task does not say what completes it: an event, or `manual`');
        for (const k of [...x.completedBy, ...x.cancelledBy])
          if (!byKey.has(k)) bad(`its ${x.action} waits for \`${k}\`, which is no event of the list`);
        for (const k of x.completedBy) if (x.cancelledBy.includes(k)) bad(`\`${k}\` both completes its task and cancels it`);
        if (x.completedBy.length && !task) bad(`only a task is completed: what stops its ${x.action} goes in *Cancelled by*`);
        if (x.cancelledBy.length && !task && x.action !== 'send_email') bad(`its ${x.action} is done at once: nothing can cancel it`);
        e.rules.push(x);
      }
    }
  return { events, problems };
}

/** The tasks an event completes, wherever they were created. */
export const completedBy = (events: EventDefinition[], key: string): { event: EventDefinition; task: EventRule }[] =>
  events.flatMap((event) => event.rules.filter((x) => x.completedBy.includes(key)).map((task) => ({ event, task })));

/** A rule in one line: what it does, to whom, when, and what ends it. */
export const ruleSays = (x: EventRule): string =>
  [
    `${x.action}: ${x.template}`,
    x.recipient && `to ${x.recipient}`,
    x.timing,
    x.completedBy.length ? `completed by ${x.completedBy.join(', ')}` : x.manual && 'completed by hand',
    x.cancelledBy.length && `cancelled by ${x.cancelledBy.join(', ')}`,
    x.condition && `if ${x.condition}`,
  ]
    .filter(Boolean)
    .join(' · ');

/**
 * The events the code emits: each name given to the one function that emits them, with the first place it is.
 *
 * @param code     the code's files, as path → text.
 * @param emitter  the name of that function: `emitEvent`, or what workspace.yaml `events.emitter` says.
 */
export function emittedEvents(code: Map<string, string>, emitter = 'emitEvent'): Map<string, string> {
  const call = new RegExp(
    `\\b${emitter.replace(/[^\w$]/g, '\\$&')}\\s*\\(\\s*(?:[^()'"\`]*,\\s*)?['"\`]([a-z][a-z0-9_-]*(?:\\.[a-z0-9_-]+)+)['"\`]`,
    'g',
  );
  const out = new Map<string, string>();
  for (const [path, text] of code)
    for (const m of text.matchAll(call)) if (!out.has(m[1])) out.set(m[1], `${path}:${text.slice(0, m.index).split('\n').length}`);
  return out;
}
