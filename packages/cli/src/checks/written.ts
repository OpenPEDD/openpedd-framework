// pedd check, `written`: what the product does is in its documents (DEC-87). A change of the product with none of them
// changed, a task that says its definition is up to date and names nothing this branch changed, and a step of a flow with no
// other way and nobody saying why. What a branch adds or changes fails; what was already so is said once per document.
import type { Spec } from '@openpedd/reader';
import { readTaskRules, readTasks, waysOut } from '@openpedd/reader';
import { rulesDocument } from '../tasks.js';
import type { Check, Context, Finding } from './index.js';

const STEP = 'Definition up to date';
const NAMED = 4;
const list = (xs: string[]) => `${xs.slice(0, NAMED).join(', ')}${xs.length > NAMED ? ` and ${xs.length - NAMED} more` : ''}`;
/** What a proof may name: `FR-STK-39`, `ENT-08.AC1`, and the short `40` that follows one is let pass. */
const NAMES = /\b(?:N?FR-[A-Z]+-\d+|(?:ENT|RULE|DEC|ADR|EVT|UC|AC|BIZ)-(?:[A-Z]+-)?\d+)\b/g;

function writtenCheck(model: Spec, { spec, written, before, every }: Context) {
  const failures: Finding[] = [];
  const warnings: Finding[] = [];
  const text = new Map(model.documents.map((d) => [d.path, d.text]));

  const left: { path: string; steps: string[] }[] = [];
  for (const prd of model.prds) {
    const now = text.get(prd.path);
    if (now === undefined || prd.status === 'deprecated') continue;
    const open = waysOut(now).filter((s) => !s.paths && !s.none);
    if (!open.length) continue;
    // Only a step this branch wrote or changed: the rest of the flow was there before.
    const was = written?.documents.includes(prd.path) ? new Set(waysOut(written.before(prd.path)).map((s) => `${s.role} ${s.does}`)) : null;
    const mine = was ? open.filter((s) => !was.has(`${s.role} ${s.does}`)) : [];
    const old = open.filter((s) => !mine.includes(s));
    const say = (xs: typeof open) => list(xs.map((s) => `${s.flow}.${s.step}`));
    if (mine.length)
      failures.push({
        path: prd.path,
        message: `${say(mine)}: what happens when it goes another way? Ask it the eight what-ifs and write its alternatives and exceptions, or *No other path from step ${mine[0].step}: why* (DEC-87)`,
      });
    if (old.length) left.push({ path: prd.path, steps: old.map((s) => `${s.flow}.${s.step}`) });
  }
  // What was already so is one line: it is gone over once, not on each change.
  const total = left.reduce((n, x) => n + x.steps.length, 0);
  if (every) for (const x of left) warnings.push({ path: x.path, message: `with no other way, and nobody says why: ${x.steps.join(', ')} (DEC-87)` });
  else if (total)
    warnings.push({
      path: `${spec}/modules`,
      message: `${total} steps of ${left.length} documents have no other way, and nobody says why: --all names them (DEC-87)`,
    });
  if (!written) return { failures, warnings };

  const { code, documents, reasons } = written;
  const rules = readTaskRules(rulesDocument(model, spec)?.text);
  const changed = written.spec.map((p) => text.get(p) ?? '').join('\n');
  let excused = reasons.length > 0;
  for (const d of model.documents.filter((x) => new RegExp(`^${spec}/changes/[^/]+/tasks\\.md$`).test(x.path))) {
    const then = new Map((readTasks(before(d.path) ?? written.before(d.path) ?? '', rules)?.tasks ?? []).map((t) => [t.id, t.closed]));
    for (const t of readTasks(d.text, rules)?.tasks ?? []) {
      // One closed before this branch closed with the rules of its day.
      if (then.get(t.id)) continue;
      const step = t.steps.find((s) => s.name.toLowerCase() === STEP.toLowerCase());
      if (!step?.settled) continue;
      if (step.state !== 'done') {
        excused = true;
        continue;
      }
      if (!t.closed || !t.touches.some((k) => ['screen', 'write', 'action', 'job'].includes(k))) continue;
      const ids = step.proof.match(NAMES) ?? [];
      const said =
        written.spec.some((p) => step.proof.includes(p) || step.proof.includes(p.slice(spec.length + 1))) || ids.some((id) => changed.includes(id));
      if (!said)
        failures.push({
          path: d.path,
          line: step.line,
          message: `${t.id}: "${STEP}" is done, and ${ids.length ? `${list([...new Set(ids)])} is in no document this branch changed` : 'it names no document'}: write what the task does, and name where (DEC-87)`,
        });
    }
  }
  if (code.length && !documents.length && !excused)
    failures.push({
      path: `${spec}/modules`,
      message: `the product changed and no document says so: ${list(code)}. Write it in its PRD; if what it does is as it was, say why in the task's "${STEP}", *not applicable*, or in the commit, \`Definition: as it was, <why>\` (DEC-87)`,
    });
  return { failures, warnings };
}

export const written: Check = {
  name: 'written',
  summary:
    'a change of the product no document says, a task up to date with nothing written, and a step of a flow with no other way and no why (DEC-87)',
  run: writtenCheck,
};
