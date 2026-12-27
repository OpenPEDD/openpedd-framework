// `pedd task`: the steps of each task of a development, by what it touches; what a command can prove, proved; and a
// task closed only with none open (ARCH-38).
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { addSteps, closeTask, isChangeId, readTasks, writeStep } from '@openpedd/reader';
import { UsageError } from '../lib/errors.js';
import { gitOut } from '../lib/git.js';
import { readWorkspace } from '../lib/workspace.js';
import type { Tasks } from '../tasks.js';
import { tasksOf } from '../tasks.js';
import type { Command, Io } from './command.js';
import { green, options, projectRoot, red, yellow } from './command.js';

const USAGE = 'pedd task DEV-nnn steps, or prove <task>, or close <task>';
const TAIL = 15;

/** The script of the project's package.json a rule's command names, `pnpm stories`; null when it is none: nothing else runs. */
function scriptOf(root: string, command: string): string | null {
  const name = command.match(/^(?:pnpm|npm|yarn|bun)(?: run)? ([\w:.-]+)$/)?.[1];
  const path = join(root, 'package.json');
  if (!name || !existsSync(path)) return null;
  const { scripts } = JSON.parse(readFileSync(path, 'utf8')) as { scripts?: Record<string, string> };
  return scripts && Object.hasOwn(scripts, name) ? name : null;
}

/** The report of a development's tasks: each with what it has settled, the next task step by step, and the next step. */
export function taskReport(id: string, { read, rules }: Tasks): string[] {
  const { tasks, next } = read;
  const own = rules.rules.filter((r) => r.origin === 'project').length;
  const out = [
    `${id} · ${tasks.filter((t) => t.closed).length} of ${tasks.length} tasks closed${own ? ` · ${own} rule(s) of this project` : ''}`,
    '',
  ];
  for (const t of tasks) {
    const settled = t.steps.filter((s) => s.settled).length;
    const waits = t.blockedBy.filter((b) => tasks.some((x) => x.id === b && !x.closed));
    const says = [`${settled} of ${t.steps.length + t.lacks.length} steps`, ...(waits.length ? [`waits for ${waits.join(', ')}`] : [])];
    out.push(`  ${t.closed ? green('✓') : yellow('○')} ${t.id} ${t.name} · ${says.join(' · ')}`);
  }
  if (!next) {
    out.push(
      '',
      tasks.every((t) => t.closed) ? green('✓ Every task is closed. /verify is next') : yellow('! Every open task waits for another open one'),
    );
    return out;
  }
  const { task, step } = next;
  out.push('', `${task.id} ${task.name}${task.touches.length ? ` · touches ${task.touches.join(', ')}` : ''}`);
  for (const s of task.steps) {
    const says = s.settled ? s.proof : s.state === 'missing' ? '' : 'nothing written: still open';
    out.push(`  ${s.settled ? green('✓') : yellow('○')} ${s.name.padEnd(24)}${s.state}${says ? ` · ${says}` : ''}`);
  }
  for (const r of task.lacks) out.push(`  ${yellow('+')} ${r.name.padEnd(24)}not in its list: pedd task ${id} steps`);
  out.push('');
  if (step) {
    out.push(`Next: ${step.name}${step.rule?.asks ? ` · ${step.rule.asks}` : ''}`);
    if (step.rule) {
      const { origin, from, command, provedBy } = step.rule;
      out.push(`  Proved by: ${command ? `${command} · pedd task ${id} prove ${task.id}` : provedBy}`);
      out.push(`  ${origin === 'project' ? 'A rule of this project' : 'OpenPEDD'}${from ? ` (${from})` : ''}`);
    }
  } else if (task.lacks.length || !task.steps.length) out.push(`Next: pedd task ${id} steps`);
  else out.push(green(`✓ No step is open. Next: pedd task ${id} close ${task.id}`));
  return out;
}

function task(args: string[], { cwd, out, err }: Io): number {
  const { opts, rest } = options(args, ['root']);
  const [id, action, one, more] = rest;
  if (!id || !isChangeId(id) || !['steps', 'prove', 'close'].includes(action) || more || (action === 'steps') === !!one) throw new UsageError(USAGE);
  const root = projectRoot(cwd, opts);
  const ws = readWorkspace(root);
  const found = tasksOf(root, ws, id);
  if (!found) throw new UsageError(`${id} has no tasks in ${ws.spec}/changes/${id}/tasks.md: /build-tests writes them, each as ## 1.1 · Name`);
  const { path, rules } = found;
  let { text, read } = found;
  const save = (next: string) => {
    if (next !== text) writeFileSync(path, next);
    text = next;
    read = readTasks(next, rules)!;
  };

  const unknown = read.tasks.find((t) => (!one || t.id === one) && (t.unknown.length || !t.touches.length));
  if (unknown)
    throw new UsageError(
      unknown.touches.length
        ? `${unknown.id} touches ${unknown.unknown.join(', ')}, which no rule applies to: correct it, or add its rule to Architecture Rules`
        : `${unknown.id} does not say what it touches: Touches: screen, write, action, data, service, job, or none`,
    );
  if (action === 'steps') {
    for (const t of read.tasks)
      if (t.lacks.length)
        out(green(`+ ${t.id}: ${t.lacks.map((r) => r.name).join(', ')}`) + (t.closed ? yellow(' · it was closed, and opens again') : ''));
    save(addSteps(text, rules));
    for (const l of taskReport(id, { path, text, read, rules })) out(l);
    return 0;
  }

  const it = () => read.tasks.find((t) => t.id === one);
  if (!it()) throw new UsageError(`${id} has no task ${one}: ${read.tasks.map((t) => t.id).join(', ')}`);
  if (it()!.lacks.length) save(addSteps(text, rules));

  if (action === 'prove') {
    const steps = it()!.steps.filter((s) => s.rule?.command && s.state !== 'not applicable');
    if (!steps.length) {
      out(`${one}: no step is proved by a command. Each one says how it is proved: pedd status ${id}`);
      return 0;
    }
    const at = gitOut(root, ['rev-parse', '--short', 'HEAD'])?.trim();
    let failed = 0;
    for (const command of new Set(steps.map((s) => s.rule!.command!))) {
      out(`$ ${command}`);
      const script = scriptOf(root, command);
      const r = script ? spawnSync(process.execPath, ['--run', script], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 }) : null;
      const passed = r?.status === 0;
      if (!passed) {
        failed++;
        if (!r) err('  not run: it is no script of package.json. Add it there, and write it as pnpm <script>');
        else for (const l of `${r.stdout ?? ''}${r.stderr ?? ''}`.trimEnd().split('\n').slice(-TAIL)) err(`  ${l}`);
      }
      for (const s of steps.filter((x) => x.rule!.command === command)) {
        save(writeStep(text, one, s.name, passed ? 'done' : 'missing', passed ? `\`${command}\` passed${at ? ` on ${at}` : ''}` : ''));
        out(passed ? green(`✓ ${s.name}`) : red(`✗ ${s.name}: ${command} ${r ? 'failed' : 'did not run'}`));
      }
    }
    return failed ? 1 : 0;
  }

  const open = it()!.steps.filter((s) => !s.settled);
  if (open.length) {
    err(red(`✗ ${one} stays open: ${open.length} step(s) left`));
    for (const s of open) err(`  ${s.name}${s.state === 'missing' ? '' : ` · ${s.state}, with nothing written`}`);
    return 1;
  }
  save(closeTask(text, one));
  out(green(`✓ ${one} closed: ${it()!.steps.length} steps settled`));
  return 0;
}

export const taskCommand: Command = {
  name: 'task',
  usage: `  pedd task DEV-nnn steps [--root <dir>]
      Writes in each task of its tasks.md the steps it lacks, by what it touches: OpenPEDD's, and the project's
      own from Additional Rules, in its Architecture Rules (ARCH-38).
  pedd task DEV-nnn prove <task>
      Runs the script of package.json of each step that is proved by one (pnpm stories), and writes the step done, or missing when it fails.
  pedd task DEV-nnn close <task>
      Closes the task, only with every step done, or not applicable, and its proof or its reason written.`,
  run: task,
};
