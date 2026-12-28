// pedd check, `events`: an event with a cell missing, one written twice, one the code emits and nobody wrote (ARCH-39).
import type { Spec } from '@openpedd/reader';
import { readEvents } from '@openpedd/reader';
import type { Check, Context, Finding } from './index.js';

function eventsCheck(model: Spec, { emitted }: Context) {
  const { events, problems } = readEvents(model);
  const failures: Finding[] = problems.map((p) => ({ path: p.path, line: p.line, message: p.message }));
  const warnings: Finding[] = [];
  const keys = new Set(events.map((e) => e.event));
  for (const [key, where] of emitted ?? []) {
    if (keys.has(key)) continue;
    const [, path, line] = where.match(/^(.*):(\d+)$/) ?? [null, where, '1'];
    // A migration is never edited: it may emit an event that was taken out since.
    const into = /(^|\/)migrations\//.test(path!) ? warnings : failures;
    into.push({ path: path!, line: Number(line), message: `the code emits \`${key}\`, which no events.md has: write it, with its rules` });
  }
  for (const e of events)
    if (!e.rules.length)
      warnings.push({ path: e.path, line: e.line, message: `${e.id} \`${e.event}\` has no rule: write what it causes, or leave it out` });
  return { failures, warnings };
}

export const events: Check = {
  name: 'events',
  summary: 'an event with a cell missing or written twice, a task nothing completes, one the code emits and nobody wrote (ARCH-39)',
  run: eventsCheck,
};
