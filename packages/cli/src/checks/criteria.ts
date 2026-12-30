// pedd check, `criteria`: each criterion of a requirement being built or later has a test named with its ID (DEC-48).
import type { Spec } from '@openpedd/reader';
import type { Check, Context, Finding } from './index.js';

/** A requirement from here on has code, so each of its criteria needs its test. */
export const BUILT = ['building', 'in_review', 'accepted', 'changing', 'live'];

/** Each criterion of what is built that no test names, with the PRD it is in. */
export function untested(model: Spec, tests: string[]): { id: string; prd: string }[] {
  const all = tests.join('\n');
  return model.requirements
    .filter((r) => BUILT.includes(r.status as string))
    .flatMap((r) => r.criteria.map((c) => ({ id: c.includes('.') ? c : `${r.id}.${c}`, prd: r.prd })))
    .filter((c) => !all.includes(c.id));
}

function criteriaCheck(model: Spec, { tests, owed }: Context) {
  const failures: Finding[] = [],
    warnings: Finding[] = [];
  if (!tests) return { failures, warnings };
  const old: string[] = [];
  for (const { id, prd } of untested(model, tests)) {
    if (owed?.criteria.has(id)) old.push(id);
    else failures.push({ path: prd, message: `${id}: no test is named with it` });
  }
  if (old.length)
    warnings.push({
      path: 'spec',
      message: `${old.length} criteria had no test before this change either: ${old.slice(0, 5).join(', ')}${old.length > 5 ? ', …' : ''}`,
    });
  return { failures, warnings };
}

export const criteria: Check = {
  name: 'criteria',
  summary: 'each criterion of a requirement being built or later has a test named with its ID (DEC-48)',
  run: criteriaCheck,
};
