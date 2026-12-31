// waysOut: each step of a PRD's flows with what leaves it (DEC-87): its alternatives and exceptions, or the line that says
// there is none and why, `No other path from steps 1, 3: only the system acts, and nothing can stop it`.
import { prdDocument } from './prd-document.js';

export interface StepWays {
  /** `F2`, and `4` or the step's own number. */
  flow: string;
  step: string;
  role: string;
  does: string;
  /** How many paths leave it. */
  paths: number;
  /** Why none does; null when nobody said. */
  none: string | null;
}

const NONE = /^(?:[-*] )?No other path from steps? ([^:]+):(.*)$/i;

export function waysOut(text: string | null | undefined): StepWays[] {
  const section = prdDocument(text).sections.find((s) => s.key === 'flows');
  if (!section?.flows?.length) return [];
  const left = new Map<string, number>();
  for (const a of section.alternates ?? []) {
    // One row may leave from several steps, of one flow or of two: `F3.2 · F5.2`.
    for (const [ref] of a.from.matchAll(/\bF\d+\.\w+/g)) left.set(ref, (left.get(ref) ?? 0) + 1);
  }
  const why = new Map<string, string>();
  let flow = '';
  for (const line of section.markdown.split('\n')) {
    flow = line.match(/^###\s+`?(F\d+)\b/)?.[1] ?? flow;
    const none = flow ? line.trim().match(NONE) : null;
    if (none?.[2].trim()) for (const [n] of none[1].matchAll(/\d+\w*/g)) why.set(`${flow}.${n}`, none[2].trim());
  }
  return section.flows.flatMap((f) =>
    f.steps.map((s) => ({
      flow: f.id,
      step: s.n,
      role: s.role,
      does: s.does,
      paths: left.get(`${f.id}.${s.n}`) ?? 0,
      none: why.get(`${f.id}.${s.n}`) ?? null,
    })),
  );
}
