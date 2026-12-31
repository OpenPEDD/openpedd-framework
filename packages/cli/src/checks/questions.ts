// pedd check, `questions`: what the eight what-ifs ask of the whole product and nobody answered (ARCH-46). A person answers;
// this only sees that none is left, and that each answer says where it is seen.
import type { Spec } from '@openpedd/reader';
import type { Sheet, State } from '../questions.js';
import { byCost, SHEET } from '../questions.js';
import type { Check, Context, Finding } from './index.js';

/** The project's sheet, and whether it is asked for: `questions: required` in workspace.yaml. */
export interface ProductQuestions extends Sheet {
  required: boolean;
  /** The project follows this pedd, so it is told that it has no sheet. */
  expected: boolean;
}
const NAMED = 6;

function questionsCheck(model: Spec, { spec, questions, every }: Context) {
  const failures: Finding[] = [];
  const warnings: Finding[] = [];
  if (!questions) return { failures, warnings };
  const path = `${spec}/${SHEET}`;
  const { rows, required, expected } = questions;
  if (!rows) {
    if (required || expected)
      (required ? failures : warnings).push({
        path,
        message: 'the questions of the product were never asked: pedd questions --write brings them (ARCH-46)',
      });
    return { failures, warnings };
  }
  const of = (s: State) => byCost(rows).filter((r) => r.state === s);
  const open = of('open');
  if (open.length) {
    const names = every ? open : open.slice(0, NAMED);
    const more = open.length > names.length ? ` and ${open.length - names.length} more` : '';
    // Nothing is built before they are asked: a development with its tasks is about to be, or is.
    const tasks = new RegExp(`^${spec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/changes/(?!archive/)[^/]+/tasks\\.md$`);
    const building = required ? model.documents.find((d) => tasks.test(d.path)) : undefined;
    const message = `${open.length} of ${rows.length} questions of the product with no answer: ${names.map((r) => r.key).join(', ')}${more}`;
    if (building) failures.push({ path, message: `${message}. ${building.path} is ready to be built: answer them first (ARCH-46)` });
    else warnings.push({ path, message: `${message}: pedd questions says each (ARCH-46)` });
  }
  // What is known is said once, by its name: each in full is `pedd questions`.
  const known = byCost(rows).filter((r) => r.state === 'missing' || r.state === 'partly');
  if (known.length)
    warnings.push({ path, message: `${known.length} known to be missing, or kept in part: ${known.map((r) => r.key).join(', ')} (ARCH-46)` });
  for (const r of [...of('unproved'), ...of('old')]) warnings.push({ path, line: r.line, message: `${r.key} · ${r.why} (ARCH-46)` });
  return { failures, warnings };
}

export const questions: Check = {
  name: 'questions',
  summary: 'what the eight what-ifs ask of the whole product: with no answer, with no proof, or known to be missing (ARCH-46)',
  run: questionsCheck,
};
