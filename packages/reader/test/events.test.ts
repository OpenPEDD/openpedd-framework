// The events of a product: read from each module's events.md, with what is wrong in them; found in the code; drawn in
// their view (ARCH-39, DEC-82).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { completedBy, emittedEvents, readEvents, readSpec, timingOf, viewData } from '../dist/index.js';
import { product } from './views-fixture.ts';

const HEAD = '| ID | Event | Trigger | Subject | Actor |\n|---|---|---|---|---|\n';
const DOES = '| Event | Condition | Action | Template | Recipient | Timing | Completed by | Cancelled by |\n|---|---|---|---|---|---|---|---|\n';
const doc = (events: string, effects: string) =>
  `---\ntitle: Events\ndescription: d\nowner: Ana\nversion: "1.0"\nupdated: "2026-12-28"\n---\n\n## Sending\n\n${HEAD}${events}\n${DOES}${effects}`;
const spec = (files: Record<string, string>) => readSpec(new Map(Object.entries({ ...product(), ...files })));
const GOOD = {
  'spec/modules/billing/events.md': doc(
    '| `EVT-01` | `invoice.sent` | An invoice is sent | [Invoice](../../foundations/domain/invoice.md) | Billing |\n',
    '| `EVT-01` | | log_activity | {person} sent it | | | |\n| `EVT-01` | invoice.due | create_task | Ask for the payment | Billing | 5 days | `invoice.paid` | `invoice.voided` |\n',
  ),
  'spec/modules/billing/events-money.md': doc(
    '| `EVT-02` | `invoice.paid` | It is paid | Invoice | The bank |\n| `EVT-03` | `invoice.voided` | It is voided | Invoice | Billing |\n',
    '| `EVT-02` | | send_email | We got your payment | The client | immediate | |\n| `EVT-03` | | send_notification | It was voided | Billing | daily_digest | |\n',
  ),
};

test('events are read across the files of a module, with what each causes and the tasks it completes', () => {
  const { events, problems } = readEvents(spec(GOOD));
  assert.deepEqual(problems, []);
  assert.deepEqual(events.map((e) => [e.id, e.event, e.subject, e.module, e.rules.length]).sort(), [
    ['EVT-01', 'invoice.sent', 'Invoice', 'billing', 2],
    ['EVT-02', 'invoice.paid', 'Invoice', 'billing', 1],
    ['EVT-03', 'invoice.voided', 'Invoice', 'billing', 1],
  ]);
  const task = events.find((e) => e.id === 'EVT-01')!.rules[1];
  assert.deepEqual([task.condition, task.completedBy, task.cancelledBy], ['invoice.due', ['invoice.paid'], ['invoice.voided']]);
  assert.deepEqual(
    completedBy(events, 'invoice.paid').map((x) => x.task.template),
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
  assert.match(said('| 1 | Send | | Invoice | |\n').join('\n'), /its ID is not[\s\S]*no name of an event[\s\S]*no trigger[\s\S]*no actor/);
  assert.match(said(one, '| `EVT-09` | | log_activity | x | | | |\n')[0], /EVT-09: it has a rule, and is no event/);
  assert.match(said(one, '| `EVT-01` | | shout | x | | | |\n')[0], /"shout" is no action: log_activity, create_task/);
  assert.match(said(one, '| `EVT-01` | | create_task | Ask | | | |\n').join('\n'), /no recipient[\s\S]*no timing[\s\S]*what completes it/);
  assert.match(
    said(one, '| `EVT-01` | | create_task | Ask | Billing | same_day | `invoice.lost` |\n')[0],
    /waits for `invoice\.lost`, which is no event/,
  );
  assert.deepEqual(said(one, '| `EVT-01` | | create_task | Ask | Billing | same_day | manual |\n'), []);
  assert.match(
    said(one, '| `EVT-01` | | create_task | Ask | Billing | same_day | `invoice.sent` | `invoice.sent` |\n')[0],
    /both completes its task and cancels it/,
  );
  assert.match(said(one, '| `EVT-01` | | create_task | Ask | Billing | soon | manual |\n')[0], /"soon" is no timing/);
  assert.match(said(one, '| `EVT-01` | | create_task | Ask | Billing | immediate | manual |\n')[0], /due on a day/);
  assert.match(said(one, '| `EVT-01` | | send_notification | Hi | Billing | 2 days | |\n')[0], /`immediate` or in the `daily_digest`/);
  assert.match(said(`${one}\n| Event | Does |\n|---|---|\n| \`EVT-01\` | x |\n`)[0], /it is not read/);
  assert.match(said(one, '| `EVT-01` | | send_email | Hi | Billing | 2 days | `invoice.sent` | |\n')[0], /only a task is completed/);
});

test('the events the code emits are found by the one function that emits them', () => {
  const code = new Map([
    ['a.ts', "export const x = 1;\nawait emitEvent('invoice.sent', { of });\nemitEvent(tx, \"invoice.paid\");\nother('invoice.no');"],
    ['b.sql', "perform emitEvent('invoice.voided', new.id);"],
  ]);
  assert.deepEqual(
    [...emittedEvents(code)],
    [
      ['invoice.sent', 'a.ts:2'],
      ['invoice.paid', 'a.ts:3'],
      ['invoice.voided', 'b.sql:1'],
    ],
  );
  assert.deepEqual([...emittedEvents(new Map([['a.ts', "tell('invoice.sent')"]]), 'tell').keys()], ['invoice.sent']);
});

test('a timing is one of its forms', () => {
  const say = (t: string) => JSON.stringify(timingOf(t));
  assert.equal(say('2, 5 business days'), '{"businessDays":[2,5]}');
  assert.equal(say('same_day'), '{"days":[0]}');
  assert.equal(say('month days 5, 10'), '{"monthDays":[5,10]}');
  assert.equal(say('1 business day before {meeting_time}'), '{"on":"meeting_time","before":1}');
  assert.equal(say('on {pay_date}'), '{"on":"pay_date"}');
  for (const no of ['', 'at once', '2 weeks', 'month day 31', 'on meeting']) assert.equal(timingOf(no), null);
});

test('FR-VEW-44.AC1 · FR-VEW-44.AC2: the view is there only for a product that has events', () => {
  assert.equal(viewData(spec({})).views.events, undefined);
  const v = viewData(spec(GOOD)).views.events;
  const m = v.matrix![0];
  assert.equal(m.title, 'billing');
  const row = m.rows.indexOf('invoice.paid');
  assert.match(m.cells[row][3], /send_email: We got your payment · to The client · immediate/);
  assert.equal(m.cells[row][4], 'Ask for the payment');
  assert.equal(v.nodes.length, 3);
});
