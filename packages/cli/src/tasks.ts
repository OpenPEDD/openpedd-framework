// The tasks of a development on disk: its `tasks.md`, and the rules its steps come from (ARCH-38). For `pedd task`,
// `pedd status` and `pedd check`.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Spec, TaskList, TaskRules } from '@openpedd/reader';
import { readSpec, readTaskRules, readTasks } from '@openpedd/reader';
import { readFiles } from '@openpedd/reader/files';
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
  const rules = readTaskRules(rulesDocument(readSpec(readFiles(root), { root: ws.spec }), ws.spec)?.text);
  const text = readFileSync(path, 'utf8');
  const read = readTasks(text, rules);
  return read ? { path, text, read, rules } : null;
}
