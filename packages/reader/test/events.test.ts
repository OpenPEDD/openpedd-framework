// The events of a product: read from each module's events.md, with what is wrong in them; found in the code; drawn in
// their view (ARCH-39, DEC-82).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { closedBy, readEvents, readSpec, toldEvents, viewData } from '../dist/index.js';
import { product } from './views-fixture.ts';

const HEAD = '| ID | Event | When | Of | By |\n|---|---|---|---|---|\n';
const DOES = '| Event | If | Does | What | To | When | Until | Dropped with |\n|---|---|---|---|---|---|---|---|\n';
const doc = (events: string, effects: string) =>
  `---\ntitle: Events\ndescription: d\nowner: Ana\nversion: "1.0"\nupdated: "2026-12-28"\n---\n\n## Sending\n\n${HEAD}${events}\n${DOES}${effects}`;
const spec = (files: Record<string, string>) => readSpec(new Map(Object.entries({ ...product(), ...files })));
const GOOD = {
  'spec/modules/billing/events.md': doc(
    '| `EVT-01` | `invoice.sent` | An invoice is sent | [Invoice](../../foundations/domain/invoice.md) | Billing |\n',
    '| `EVT-01` | | record | {person} sent it | | | |\n| `EVT-01` | It has a due date | task | Ask for the payment | Billing | In 5 days | `invoice.paid` | `invoice.voided` |\n',
  ),
  'spec/modules/billing/events-money.md': doc(
    '| `EVT-02` | `invoice.paid` | It is paid | Invoice | The bank |\n| `EVT-03` | `invoice.voided` | It is voided | Invoice | Billing |\n',
    '| `EVT-02` | | mail | We got your payment | The client | At once | |\n| `EVT-03` | | notify | It was voided | Billing | Daily | |\n',
  ),
};

test('events are read across the files of a module, with what each causes and the tasks it closes', () => {
  const { events, problems } = readEvents(spec(GOOD));
  assert.deepEqual(problems, []);
  assert.deepEqual(events.map((e) => [e.id, e.key, e.of, e.module, e.effects.length]).sort(), [
    ['EVT-01', 'invoice.sent', 'Invoice', 'billing', 2],
    ['EVT-02', 'invoice.paid', 'Invoice', 'billing', 1],
    ['EVT-03', 'invoice.voided', 'Invoice', 'billing', 1],
  ]);
  const task = events.find((e) => e.id === 'EVT-01')!.effects[1];
  assert.deepEqual([task.if, task.until, task.dropped], ['It has a due date', ['invoice.paid'], ['invoice.voided']]);
  assert.deepEqual(
    closedBy(events, 'invoice.paid').map((x) => x.task.what),
    ['Ask for the payment'],
  );
});

test('what is wrong in the list is said, with its line', () => {
  const said = (events: string, effects = '') =>
    readEvents(spec({ 'spec/modules/billing/events.md': doc(events, effects) })).problems.map((p) => p.message);
  const one = '| `EVT-01` | `invoice.sent` | It is sent | Invoice | Billing |\n';
  assert.match(
    said(`${one}| \`EVT-01\` | \`invoice.sent\` | Again | Invoice | Billing |\n`).join('\n'),
    /`EVT-01` is already in[\s\S]*`invoice\.sent` is already in/,
  );
  assert.match(
    said('| 1 | Send | | Invoice | |\n').join('\n'),
    /its ID is not[\s\S]*no name of an event[\s\S]*when it happens[\s\S]*who makes it happen/,
  );
  assert.match(said(one, '| `EVT-09` | | record | x | | | |\n')[0], /EVT-09: it causes something, and is no event/);
  assert.match(said(one, '| `EVT-01` | | shout | x | | | |\n')[0], /"shout" is nothing an event does: record, task/);
  assert.match(said(one, '| `EVT-01` | | task | Ask | | | |\n').join('\n'), /to whom[\s\S]*say when[\s\S]*what completes it/);
  assert.match(said(one, '| `EVT-01` | | task | Ask | Billing | Today | `invoice.lost` |\n')[0], /waits for `invoice\.lost`, which is no event/);
  assert.deepEqual(said(one, '| `EVT-01` | | task | Ask | Billing | Today | By hand |\n'), []);
  assert.match(
    said(one, '| `EVT-01` | | task | Ask | Billing | Today | `invoice.sent` | `invoice.sent` |\n')[0],
    /both completes its task and drops it/,
  );
  assert.match(said(one, '| `EVT-01` | | mail | Hi | Billing | In 2 days | `invoice.sent` | |\n')[0], /only a task is completed/);
});

test('the events the code tells are found by the one function that tells them', () => {
  const code = new Map([
    ['a.ts', "export const x = 1;\nawait happened('invoice.sent', { of });\nhappened(tx, \"invoice.paid\");\nother('invoice.no');"],
    ['b.sql', "perform happened('invoice.voided', new.id);"],
  ]);
  assert.deepEqual(
    [...toldEvents(code)],
    [
      ['invoice.sent', 'a.ts:2'],
      ['invoice.paid', 'a.ts:3'],
      ['invoice.voided', 'b.sql:1'],
    ],
  );
  assert.deepEqual([...toldEvents(new Map([['a.ts', "emit('invoice.sent')"]]), 'emit').keys()], ['invoice.sent']);
});

test('FR-VEW-44.AC1 · FR-VEW-44.AC2: the view is there only for a product that has events', () => {
  assert.equal(viewData(spec({})).views.events, undefined);
  const v = viewData(spec(GOOD)).views.events;
  const m = v.matrix![0];
  assert.equal(m.title, 'billing');
  const row = m.rows.indexOf('invoice.paid');
  assert.match(m.cells[row][3], /mail: We got your payment · to The client · At once/);
  assert.equal(m.cells[row][4], 'Ask for the payment');
  assert.equal(v.nodes.length, 3);
});
