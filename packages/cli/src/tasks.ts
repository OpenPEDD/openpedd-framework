// The tasks and the stages of a development on disk: its `tasks.md` and `stages.md`, the rules their steps come from,
// and the scripts that prove them (ARCH-38). For `pedd task`, `pedd rules`, `pedd status` and `pedd check`.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Spec, Task, TaskList, TaskRules } from '@openpedd/reader';
import { readSpec, readStageSteps, readTaskRules, readTasks } from '@openpedd/reader';
import { readFiles } from '@openpedd/reader/files';
import { gitOut } from './lib/git.js';
import type { Workspace } from './lib/workspace.js';

/** The document a project writes its own rules in, by its title. */
export const RULES_TITLE = 'Architecture Rules';

/** Where a project's own rules are, and their text: null when it has none. */
export function rulesDocument(model: Spec, spec: string): { path: string; text: string } | null {
  const d = model.documents.find(
    (x) => x.path.startsWith(`${spec}/foundations/`) && String(x.frontmatter.title ?? '').toLowerCase() === RULES_TITLE.toLowerCase(),
  );
  return d ? { path: d.path, text: d.text } : null;
}

/** The rules of the project on disk, and the document they are written in. */
export function rulesOf(root: string, ws: Workspace): { rules: TaskRules; path: string | null } {
  const document = rulesDocument(readSpec(readFiles(root), { root: ws.spec }), ws.spec);
  return { rules: readTaskRules(document?.text), path: document?.path ?? null };
}

/** Where a development keeps what its stages leave. */
export const stagesPath = (root: string, ws: Workspace, id: string) => join(root, ws.spec, 'changes', id, 'stages.md');

/** The stages of a development that have a rule of the project to keep, as written; none when it has no `stages.md`. */
export function stagesOf(root: string, ws: Workspace, id: string): Task[] {
  const path = stagesPath(root, ws, id);
  return existsSync(path) ? readStageSteps(readFileSync(path, 'utf8'), rulesOf(root, ws).rules) : [];
}

export interface Tasks {
  path: string;
  text: string;
  read: TaskList;
  rules: TaskRules;
}

/** The tasks of a development; null when it has no `tasks.md`, or it lists none. */
export function tasksOf(root: string, ws: Workspace, id: string): Tasks | null {
  const path = join(root, ws.spec, 'changes', id, 'tasks.md');
  if (!existsSync(path)) return null;
  const { rules } = rulesOf(root, ws);
  const text = readFileSync(path, 'utf8');
  const read = readTasks(text, rules);
  return read ? { path, text, read, rules } : null;
}

const TAIL = 15;

/** The script of the project's package.json a rule's command names, `pnpm stories`; null when it is none: nothing else runs. */
export function scriptOf(root: string, command: string): string | null {
  const name = command.match(/^(?:pnpm|npm|yarn|bun)(?: run)? ([\w:.-]+)$/)?.[1];
  const path = join(root, 'package.json');
  if (!name || !existsSync(path)) return null;
  const { scripts } = JSON.parse(readFileSync(path, 'utf8')) as { scripts?: Record<string, string> };
  return scripts && Object.hasOwn(scripts, name) ? name : null;
}

/**
 * Runs the script of each step that one proves, and writes each done, or missing when it fails. Returns how many failed.
 * The script reads what it is run for in PEDD_CHANGE, PEDD_STAGE and PEDD_TASK; it passes when it ends with 0.
 */
export function prove(
  root: string,
  at: { change: string; stage: string; task?: string },
  steps: Task['steps'],
  { out, err }: { out: (line: string) => void; err: (line: string) => void },
  write: (step: string, state: string, proof: string) => void,
): number {
  const commit = gitOut(root, ['rev-parse', '--short', 'HEAD'])?.trim();
  const env = { ...process.env, PEDD_CHANGE: at.change, PEDD_STAGE: at.stage, PEDD_TASK: at.task ?? '' };
  let failed = 0;
  for (const command of new Set(steps.map((s) => s.rule!.command!))) {
    out(`$ ${command}`);
    const script = scriptOf(root, command);
    const r = script ? spawnSync(process.execPath, ['--run', script], { cwd: root, env, encoding: 'utf8', maxBuffer: 1 << 28 }) : null;
    const passed = r?.status === 0;
    if (!passed) {
      failed++;
      if (!r) err('  not run: it is no script of package.json. Add it there, and write it as pnpm <script>');
      else for (const l of `${r.stdout ?? ''}${r.stderr ?? ''}`.trimEnd().split('\n').slice(-TAIL)) err(`  ${l}`);
    }
    for (const s of steps.filter((x) => x.rule!.command === command)) {
      write(s.name, passed ? 'done' : 'missing', passed ? `\`${command}\` passed${commit ? ` on ${commit}` : ''}` : '');
      out(passed ? `✓ ${s.name}` : `✗ ${s.name}: ${command} ${r ? 'failed' : 'did not run'}`);
    }
  }
  return failed;
}
