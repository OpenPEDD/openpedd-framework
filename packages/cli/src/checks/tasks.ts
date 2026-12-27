// pedd check, `tasks`: a task closed with a step open, or without one its rules ask for; and the project's own rules, whole (ARCH-38).
import type { Spec } from '@openpedd/reader';
import { readTaskRules, readTasks } from '@openpedd/reader';
import { rulesDocument } from '../tasks.js';
import type { Check, Context, Finding } from './index.js';

function tasksCheck(model: Spec, { spec, before }: Context) {
  const failures: Finding[] = [];
  const document = rulesDocument(model, spec);
  const rules = readTaskRules(document?.text);
  for (const p of rules.problems) failures.push({ path: document!.path, line: p.line, message: p.message });
  const file = new RegExp(`^${spec}/changes/((?:DEV|CHG)-\\d+)/tasks\\.md$`);
  for (const d of model.documents) {
    const id = d.path.match(file)?.[1];
    if (!id) continue;
    // What was already on the base closed with the rules of its day: only a development of this branch is asked for today's.
    const mine = before(d.path) == null;
    for (const t of readTasks(d.text, rules)?.tasks ?? []) {
      const fail = (message: string, line = t.line) => failures.push({ path: d.path, line, message: `${t.id}: ${message}` });
      if (mine && !t.touches.length) fail('it does not say what it touches');
      if (mine && t.unknown.length) fail(`it touches ${t.unknown.join(', ')}, which no rule applies to`);
      if (!t.closed) continue;
      for (const s of t.steps)
        if (!s.settled) fail(`closed, and "${s.name}" is ${s.state === 'missing' ? 'open' : `${s.state}, with nothing written`}`, s.line);
      if (mine && t.lacks.length) fail(`closed without ${t.lacks.map((r) => `"${r.name}"`).join(', ')}: pedd task ${id} steps`);
    }
  }
  return { failures, warnings: [] };
}

export const tasks: Check = {
  name: 'tasks',
  summary: "a task closed with a step open or without one it needs, and a project's rule with a cell missing (ARCH-38)",
  run: tasksCheck,
};
