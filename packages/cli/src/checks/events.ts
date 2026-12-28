// pedd check, `events`: an event with a cell missing, one written twice, one the code tells and nobody wrote (ARCH-39).
import type { Spec } from '@openpedd/reader';
import { readEvents } from '@openpedd/reader';
import type { Check, Context, Finding } from './index.js';

function eventsCheck(model: Spec, { told }: Context) {
  const { events, problems } = readEvents(model);
  const failures: Finding[] = problems.map((p) => ({ path: p.path, line: p.line, message: p.message }));
  const warnings: Finding[] = [];
  const keys = new Set(events.map((e) => e.key));
  for (const [key, where] of told ?? []) {
    if (keys.has(key)) continue;
    const [, path, line] = where.match(/^(.*):(\d+)$/) ?? [null, where, '1'];
    // A migration is never edited: it may tell an event that was taken out since.
    const into = /(^|\/)migrations\//.test(path!) ? warnings : failures;
    into.push({ path: path!, line: Number(line), message: `the code tells \`${key}\`, which no events.md has: write it, with what it causes` });
  }
  for (const e of events)
    if (!e.effects.length)
      warnings.push({ path: e.path, line: e.line, message: `${e.id} \`${e.key}\` causes nothing: say what it causes, or leave it out` });
  return { failures, warnings };
}

export const events: Check = {
  name: 'events',
  summary: 'an event with a cell missing or written twice, a task no event closes, one the code tells and nobody wrote (ARCH-39)',
  run: eventsCheck,
};
