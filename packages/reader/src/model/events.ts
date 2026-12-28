// readEvents · toldEvents · eventsIn: what happens in a product and what each thing causes, read from the `events.md` of
// each module; and which of them the code tells (ARCH-39, DEC-82). A product with none has no events.
//
//   | ID | Event | When | Of | By |
//   |---|---|---|---|---|
//   | `EVT-01` | `invoice.sent` | An invoice is sent | Invoice | Billing |
//
//   | Event | If | Does | What | To | When | Until | Dropped with |
//   |---|---|---|---|---|---|---|---|
//   | `EVT-01` | It has no due date | task | Ask for the date | Billing | In 1 working day | `invoice.dated` | `invoice.voided` |
import type { DocTable } from '../markdown.js';
import { clean, code, colOf, readDoc } from '../markdown.js';
import type { Spec } from './spec.js';

/** What an event may cause: a closed list, one engine for all (ARCH-39). */
export const EVENT_DOES: Record<string, string> = {
  record: 'A line in the history of what it is of',
  task: 'Something a person has to do, until another event closes it',
  notify: 'A notification to a person, in the product',
  mail: 'A mail to a person',
  send: 'A message to another system',
  run: 'An action of the product',
  track: 'A measure for the metrics',
};

/** One thing an event causes. */
export interface EventEffect {
  if: string;
  does: string;
  what: string;
  to: string;
  when: string;
  /** For a task: the events that complete it. */
  until: string[];
  untilSays: string;
  /** For a task, or a mail that waits for its day: the events that make it no longer needed. */
  dropped: string[];
  line: number;
}
/** One thing that happens. */
export interface ProductEvent {
  id: string;
  key: string;
  when: string;
  of: string;
  by: string;
  module: string;
  path: string;
  line: number;
  effects: EventEffect[];
}
export interface ProductEvents {
  events: ProductEvent[];
  problems: { path: string; line: number; message: string }[];
}

const FILE = /\/modules\/([\w-]+)\/events(?:-[\w-]+)?\.md$/;
const KEY = /^[a-z][a-z0-9_-]*(?:\.[a-z0-9_-]+)+$/;
const cell = (cells: string[], i: number): string => (i < 0 ? '' : clean(cells[i] ?? '').replace(/^[—-]$/, ''));
const cols = (t: DocTable, ...names: string[]): number[] => names.map((n) => colOf(t.header, new RegExp(`^${n}$`, 'i')));

/** Every event of a spec, in the order written, each with what it causes. */
export function readEvents(model: Spec): ProductEvents {
  const events: ProductEvent[] = [];
  const problems: ProductEvents['problems'] = [];
  const byId = new Map<string, ProductEvent>();
  const byKey = new Map<string, ProductEvent>();
  const docs = model.documents
    .flatMap((d) => {
      const module = d.path.match(FILE)?.[1];
      return module ? [{ module, doc: readDoc(d.path, d.text) }] : [];
    })
    .sort((a, b) => (a.doc.path < b.doc.path ? -1 : 1));
  for (const { module, doc } of docs)
    for (const t of doc.tables) {
      const [id, key, when, of, by, does] = cols(t, 'id', 'event', 'when', 'of', 'by', 'does');
      if (id < 0 || key < 0 || does >= 0) continue;
      for (const r of t.rows) {
        const e: ProductEvent = {
          id: cell(r.cells, id),
          key: cell(r.cells, key),
          when: cell(r.cells, when),
          of: cell(r.cells, of),
          by: cell(r.cells, by),
          module,
          path: doc.path,
          line: r.line,
          effects: [],
        };
        const bad = (message: string) => problems.push({ path: doc.path, line: r.line, message: `${e.id || e.key || 'a row'}: ${message}` });
        if (!/^EVT-\d+$/.test(e.id)) bad('its ID is not `EVT-nn`');
        if (!KEY.test(e.key)) bad(`"${e.key}" is no name of an event: write \`thing.done\``);
        if (!e.when) bad('it does not say when it happens');
        if (!e.by) bad('it does not say who makes it happen');
        for (const [same, map] of [
          [e.id, byId],
          [e.key, byKey],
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
      const [event, cond, does, what, to, when, until, dropped] = cols(t, 'event', 'if', 'does', 'what', 'to', 'when', 'until', 'dropped with');
      if (event < 0 || does < 0) continue;
      for (const r of t.rows) {
        const name = cell(r.cells, event);
        const e = byId.get(name) ?? byKey.get(name);
        const bad = (message: string) => problems.push({ path: doc.path, line: r.line, message: `${name || 'a row'}: ${message}` });
        if (!e) {
          bad('it causes something, and is no event of the list');
          continue;
        }
        const x: EventEffect = {
          if: cell(r.cells, cond),
          does: cell(r.cells, does).toLowerCase(),
          what: cell(r.cells, what),
          to: cell(r.cells, to),
          when: cell(r.cells, when),
          until: code(until < 0 ? '' : r.cells[until]),
          untilSays: cell(r.cells, until),
          dropped: code(dropped < 0 ? '' : r.cells[dropped]),
          line: r.line,
        };
        if (!(x.does in EVENT_DOES)) bad(`"${x.does}" is nothing an event does: ${Object.keys(EVENT_DOES).join(', ')}`);
        if (!x.what) bad(`its ${x.does} does not say what`);
        if (['task', 'notify', 'mail', 'send'].includes(x.does) && !x.to) bad(`its ${x.does} does not say to whom`);
        if (['task', 'notify', 'mail'].includes(x.does) && !x.when) bad(`its ${x.does} does not say when`);
        if (x.does === 'task' && !x.untilSays) bad('its task does not say what completes it: an event, or *by hand*');
        for (const k of [...x.until, ...x.dropped]) if (!byKey.has(k)) bad(`its ${x.does} waits for \`${k}\`, which is no event of the list`);
        for (const k of x.until) if (x.dropped.includes(k)) bad(`\`${k}\` both completes its task and drops it`);
        if (x.until.length && x.does !== 'task') bad(`only a task is completed: what drops its ${x.does} goes in *Dropped with*`);
        e.effects.push(x);
      }
    }
  return { events, problems };
}

/** The tasks an event completes, wherever they were asked. */
export const closedBy = (events: ProductEvent[], key: string): { event: ProductEvent; task: EventEffect }[] =>
  events.flatMap((event) => event.effects.filter((x) => x.until.includes(key)).map((task) => ({ event, task })));

/**
 * The events the code tells: each name given to the one function that tells them, with the first place it is.
 *
 * @param code    the code's files, as path → text.
 * @param toldBy  the name of that function: `happened`, or what workspace.yaml `events.told_by` says.
 */
export function toldEvents(code: Map<string, string>, toldBy = 'happened'): Map<string, string> {
  const call = new RegExp(
    `\\b${toldBy.replace(/[^\w$]/g, '\\$&')}\\s*\\(\\s*(?:[^()'"\`]*,\\s*)?['"\`]([a-z][a-z0-9_-]*(?:\\.[a-z0-9_-]+)+)['"\`]`,
    'g',
  );
  const out = new Map<string, string>();
  for (const [path, text] of code)
    for (const m of text.matchAll(call)) if (!out.has(m[1])) out.set(m[1], `${path}:${text.slice(0, m.index).split('\n').length}`);
  return out;
}
