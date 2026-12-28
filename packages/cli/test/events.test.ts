// `pedd events`, the check `events`, and the optional piece that brings them (ARCH-39, DEC-82, FR-WSP-21).
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { main } from '../dist/cli.js';
import { repo, write } from './helpers.ts';

async function run(cwd: string, args: string[], yes = '') {
  const out: string[] = [];
  const ask = async (q: string, proposal: string) => (yes && q.includes(yes) ? 'yes' : proposal);
  const code = await main(args, { cwd, out: (l) => out.push(l), err: (l) => out.push(l), ask });
  // biome-ignore lint/suspicious/noControlCharactersInRegex: the colors of the terminal
  return { code, out: out.join('\n').replace(/\x1b\[\d+m/g, '') };
}
const fm = (title: string) => `---\ntitle: ${title}\ndescription: d\nowner: K\nversion: "1.0"\nupdated: "2026-12-28"\n---\n\n`;
const EVENTS = `${fm('Events')}| ID | Event | Trigger | Subject | Actor |\n|---|---|---|---|---|\n| \`EVT-01\` | \`sale.won\` | It is won | Sale | Seller |\n| \`EVT-02\` | \`sale.lost\` | It is lost | Sale | Seller |\n\n| Event | Condition | Action | Template | Recipient | Timing | Completed by |\n|---|---|---|---|---|---|---|\n| \`EVT-01\` | | send_notification | Won | management | daily_digest | |\n| \`EVT-02\` | | log_activity | Lost | | | |\n`;
const text = (dir: string, p: string) => readFileSync(join(dir, p), 'utf8');
const RULES = 'spec/foundations/architecture/rules.md';

test('pedd events and its check: written, emitted, and emitted by the code with nobody writing it', async () => {
  const { work } = repo({
    'spec/modules/sales/events.md': EVENTS,
    'src/sales.ts': "emitEvent('sale.won', sale);\n",
    'src/sales.test.ts': "emitEvent('sale.test', sale);\n",
  });
  let r = await run(work, ['events']);
  assert.match(r.out, /sales · 1 of 2 emitted by the code\n {2}✓ EVT-01 sale\.won[\s\S]*○ EVT-02 sale\.lost/);
  r = await run(work, ['events', '--missing', '--json']);
  assert.deepEqual(
    JSON.parse(r.out).map((e: { event: string }) => e.event),
    ['sale.lost'],
  );
  assert.equal((await run(work, ['check', '--only', 'events'])).code, 0);
  write(work, { 'src/more.ts': "\nemitEvent('sale.paused', sale);\n", 'db/migrations/1.sql': "select emitEvent('sale.old', 1);\n" });
  r = await run(work, ['check', '--only', 'events']);
  assert.equal(r.code, 1);
  assert.match(r.out, /✗ events · src\/more\.ts:2: the code emits `sale\.paused`, which no events\.md has/);
  assert.match(r.out, /! events · db\/migrations\/1\.sql:1: the code emits `sale\.old`/);
  write(work, { 'workspace.yaml': `${text(work, 'workspace.yaml')}events: { emitter: tell }\n` });
  assert.match((await run(work, ['events'])).out, /0 of 2 emitted/);
});

test('FR-WSP-21.AC1 · FR-WSP-21.AC3: init brings events only when they are wanted', async () => {
  const dir = () => mkdtempSync(join(tmpdir(), 'pedd-events-'));
  const DOC = 'spec/foundations/architecture/events.md';
  const asked = dir();
  let r = await run(asked, ['init'], 'events piece');
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(join(asked, DOC)));
  assert.match(text(asked, 'workspace.yaml'), /^events: \{ emitter: emitEvent \}/m);
  assert.equal(text(asked, RULES).match(/ARCH-39/g)?.length, 3);
  assert.match(text(asked, 'spec/foundations/architecture/README.md'), /\[Events\]\(events\.md\)/);
  assert.match((await run(asked, ['rules', 'build'])).out, /One way to emit it/);
  assert.equal((await run(asked, ['check'])).code, 0);

  const named = dir();
  assert.equal((await run(named, ['init', '--yes', '--with', 'events'])).code, 0);
  assert.equal(text(named, RULES), text(asked, RULES));

  const plain = dir();
  r = await run(plain, ['init', '--yes']);
  assert.match(r.out, /pedd add events/);
  assert.ok(!existsSync(join(plain, DOC)) && !existsSync(join(plain, 'options')));
  assert.doesNotMatch(text(plain, 'workspace.yaml'), /^events:/m);

  const wrong = dir();
  r = await run(wrong, ['init', '--yes', '--with', 'magic']);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /magic is no optional piece: events/);
  assert.ok(!existsSync(join(wrong, 'workspace.yaml')));
});

test('FR-WSP-21.AC2: pedd add brings them to a project with rules of its own, once', async () => {
  const own = `${fm('Architecture Rules')}## Additional Rules\n\n| Rule | Stage | Applies to | Leaves | Proved by | Decided in |\n|---|---|---|---|---|---|\n| Voided | build | write | It stays | A test | ADR-1 |\n\n## After\n\nWords.\n`;
  const { work } = repo({ [RULES]: own });
  const before = await run(work, ['add', 'events', '--dry-run']);
  assert.match(before.out, /change .*rules\.md/);
  assert.equal(text(work, RULES), own);
  const r = await run(work, ['add', 'events']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /rules\.md: changed · backup in \.pedd\/backups/);
  const now = text(work, RULES);
  assert.match(now, /\| Voided \|[^\n]*\n\| Every event is written \|/);
  assert.match(now, /## After\n\nWords\.\n$/);
  assert.match((await run(work, ['add', 'events'])).out, /already here/);
  assert.equal(text(work, RULES), now);
  assert.notEqual((await run(work, ['add', 'magic'])).code, 0);
});
