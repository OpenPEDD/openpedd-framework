// `pedd rules`: what this project decided each stage of the cycle must keep, read before the stage starts; and, for a
// development, written in its stages.md and proved (ARCH-38). Those of `build` go to each task: `pedd task`.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import type { TaskRule } from '@openpedd/reader';
import { addSteps, CYCLE_STAGES, isChangeId, readStageSteps, TASK_KINDS, writeStep } from '@openpedd/reader';
import { UsageError } from '../lib/errors.js';
import { readWorkspace } from '../lib/workspace.js';
import { prove, rulesOf, stagesPath, tasksOf } from '../tasks.js';
import type { Command, Io } from './command.js';
import { green, options, projectRoot, yellow } from './command.js';

const USAGE = `pedd rules [${CYCLE_STAGES.join('|')}] [DEV-nnn [--touches screen,write] [--prove]]`;

/** A rule in the lines a person or an agent reads: what it asks, how it is proved, and where the rest is. */
function lines(r: TaskRule, path: string): string[] {
  const guide = r.guide && !/^[a-z]+:/i.test(r.guide) ? posix.join(posix.dirname(path), r.guide.replace(/#.*$/, '')) : r.guide;
  return [
    `  ${r.name} · ${r.appliesTo.join(', ')}`,
    `      ${r.asks}`,
    `      Proved by: ${r.command ?? r.provedBy}${r.from ? ` · decided in ${r.from}` : ''}`,
    ...(guide ? [`      Read ${guide}`] : []),
  ];
}

function rules(args: string[], { cwd, out, err }: Io): number {
  const { opts, rest } = options(args, ['root', 'touches'], ['prove', 'json']);
  const [stage, id, more] = rest;
  if (more || (stage && !CYCLE_STAGES.includes(stage)) || (id && !isChangeId(id)) || (!id && (opts.touches || opts.prove)))
    throw new UsageError(USAGE);
  const root = projectRoot(cwd, opts);
  const ws = readWorkspace(root);
  const { rules: all, path } = rulesOf(root, ws);
  // The framework's own are in each stage's procedure and in each task: here, what this project wrote.
  const own = all.rules.filter((r) => r.line);
  const of = (s: string) => own.filter((r) => r.stages.includes(s));
  if (opts.json && !id) {
    out(JSON.stringify(stage ? of(stage) : own, null, 2));
    return 0;
  }
  for (const s of stage ? [stage] : CYCLE_STAGES.filter((x) => of(x).length)) {
    out(of(s).length ? `${s} · ${of(s).length} rule(s) of this project` : `${s} · this project has no rule for it`);
    for (const r of of(s)) for (const l of lines(r, path!)) out(l);
  }
  if (!stage && !own.length) out('This project has no rule of its own: Additional Rules, in its Architecture Rules');
  if (!id) return 0;
  if (stage === 'build') {
    out(`Each task keeps them: pedd task ${id} steps`);
    return 0;
  }
  if (!of(stage).length) return 0;

  const file = stagesPath(root, ws, id);
  let text = existsSync(file) ? readFileSync(file, 'utf8') : `# ${id} · Stages\n`;
  const before = existsSync(file) ? text : null;
  const it = () => readStageSteps(text, all).find((s) => s.id === stage);
  const said = (opts.touches ?? '')
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  const kinds = new Set([...Object.keys(TASK_KINDS), ...all.rules.flatMap((r) => r.appliesTo)]);
  kinds.delete('every');
  const odd = said.filter((k) => !kinds.has(k));
  if (odd.length) throw new UsageError(`${odd.join(', ')}: no rule applies to it. One of ${[...kinds].join(', ')}`);
  // Said now; else what it already says, with what its tasks turned out to touch.
  const built = tasksOf(root, ws, id)?.read.tasks.flatMap((t) => t.touches) ?? [];
  const touches = said.length ? said : [...new Set([...(it()?.touches ?? []), ...built])].filter((k, _, a) => k !== 'none' || a.length === 1);
  if (!it()) {
    if (!touches.length) throw new UsageError(`say what ${id} touches: pedd rules ${stage} ${id} --touches screen,write (${[...kinds].join(', ')})`);
    text = `${text.trimEnd()}\n\n## ${stage}\n\nTouches: ${touches.join(', ')}\n`;
  } else if (touches.join() !== it()!.touches.join()) {
    const rows = text.split('\n');
    const at = rows.findIndex((l, i) => i >= it()!.line && /^Touches:/i.test(l));
    const next = rows.findIndex((l, i) => i >= it()!.line && /^#{1,2}\s/.test(l));
    const line = `Touches: ${touches.join(', ')}`;
    if (at >= 0 && (next < 0 || at < next)) rows[at] = line;
    else rows.splice(it()!.line, 0, '', line);
    text = rows.join('\n');
  }
  const save = (next: string) => {
    text = next;
    if (text !== before) writeFileSync(file, text);
  };
  save(addSteps(text, all));

  let failed = 0;
  if (opts.prove) {
    const steps = it()!.steps.filter((s) => s.rule?.command && s.state !== 'not applicable');
    out('');
    if (steps.length)
      failed = prove(root, { change: id, stage }, steps, { out, err }, (name, state, proof) => save(writeStep(text, stage, name, state, proof)));
    else out(`${stage}: no rule is proved by a script`);
  }
  const { steps } = it()!;
  out(`\n${id} · ${stage}: ${steps.filter((s) => s.settled).length} of ${steps.length} settled, in ${ws.spec}/changes/${id}/stages.md`);
  for (const s of steps) out(`  ${s.settled ? green('✓') : yellow('○')} ${s.name} · ${s.state}${s.proof ? ` · ${s.proof}` : ''}`);
  if (!steps.length) out('  No rule applies to what it touches');
  return failed ? 1 : 0;
}

export const rulesCommand: Command = {
  name: 'rules',
  usage: `  pedd rules [<stage>] [--root <dir>] [--json]
      What this project decided each stage must keep, from Additional Rules in its Architecture Rules: what it asks,
      how it is proved, and the document that explains it. Read before the stage starts (ARCH-38).
  pedd rules <stage> DEV-nnn [--touches screen,write] [--prove]
      Writes in the stages.md of that development those that apply to what it touches, each open until its proof or its
      reason is written. --prove runs the script of package.json of each one that is proved by one. Those of build go
      to each task: pedd task.`,
  run: rules,
};
