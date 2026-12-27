// pedd check, `tasks`: a task closed with a step open, or without one its rules ask for; a stage left behind with a rule
// of the project open; and those rules, whole (ARCH-38).
import type { Spec } from '@openpedd/reader';
import { CYCLE_STAGES, readStageSteps, readTaskRules, readTasks } from '@openpedd/reader';
import { rulesDocument, scriptOf } from '../tasks.js';
import type { Check, Context, Finding } from './index.js';

function tasksCheck(model: Spec, { root, spec, before }: Context) {
  const failures: Finding[] = [];
  const document = rulesDocument(model, spec);
  const rules = readTaskRules(document?.text);
  for (const p of rules.problems) failures.push({ path: document!.path, line: p.line, message: p.message });
  for (const r of rules.rules)
    if (r.command && !scriptOf(root, r.command))
      failures.push({
        path: document!.path,
        line: r.line,
        message: `"${r.name}" is proved by \`${r.command}\`, which is no script of package.json: write it as \`pnpm <script>\``,
      });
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
  // A stage is behind once a later one has begun: what the project asks of it is then settled, or it was forgotten.
  const folders = new Set(
    model.documents.flatMap((d) => d.path.match(new RegExp(`^${spec}/changes/((?:DEV|CHG)-\\d+)/(?:tasks|stages)\\.md$`))?.[1] ?? []),
  );
  for (const id of folders) {
    const at = (name: string) => `${spec}/changes/${id}/${name}.md`;
    if (before(at('stages')) != null || before(at('tasks')) != null) continue;
    const text = (name: string) => model.documents.find((d) => d.path === at(name))?.text;
    const built = readTasks(text('tasks'), rules)?.tasks ?? [];
    const written = readStageSteps(text('stages'), rules);
    const begun = [...written.map((s) => s.id), ...(built.length ? ['build-tests'] : []), ...(built.some((t) => t.closed) ? ['build'] : [])];
    const last = Math.max(-1, ...begun.map((s) => CYCLE_STAGES.indexOf(s)));
    const touched = new Set(['every', ...built.flatMap((t) => t.touches)]);
    for (const stage of CYCLE_STAGES.slice(0, Math.max(0, last))) {
      if (stage === 'build') continue;
      const s = written.find((x) => x.id === stage);
      const open = (s?.steps ?? []).filter((x) => !x.settled).map((x) => x.name);
      const has = new Set((s?.steps ?? []).map((x) => x.name.toLowerCase()));
      const kinds = [...touched, ...(s?.touches ?? [])];
      const never = rules.rules.filter(
        (r) => r.stages.includes(stage) && r.appliesTo.some((k) => kinds.includes(k)) && !has.has(r.name.toLowerCase()),
      );
      const left = [...open, ...never.map((r) => r.name)];
      if (left.length)
        failures.push({
          path: s ? at('stages') : at(built.length ? 'tasks' : 'stages'),
          line: s?.line ?? 1,
          message: `${stage} is behind, and ${left.map((n) => `"${n}"`).join(', ')} is not settled: pedd rules ${stage} ${id}`,
        });
    }
  }
  return { failures, warnings: [] };
}

export const tasks: Check = {
  name: 'tasks',
  summary: "a task closed, or a stage left behind, with a step open or without one it needs, and a project's rule with a cell missing (ARCH-38)",
  run: tasksCheck,
};
