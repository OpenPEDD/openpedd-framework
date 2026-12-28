// `pedd events`: what happens in the product, what each thing causes, and whether the code emits it (ARCH-39).
import { completedBy, readEvents, readSpec, ruleSays } from '@openpedd/reader';
import { readFiles } from '@openpedd/reader/files';
import { readWorkspace } from '../lib/workspace.js';
import { emittedIn } from '../sources.js';
import type { Command, Io } from './command.js';
import { green, options, projectRoot, yellow } from './command.js';

function run(args: string[], { cwd, out }: Io): number {
  const { opts } = options(args, ['module', 'root'], ['missing', 'json']);
  const root = projectRoot(cwd, opts);
  const ws = readWorkspace(root);
  const { events } = readEvents(readSpec(readFiles(root), { root: ws.spec }));
  if (!events.length) {
    out(opts.json ? '[]' : 'This project has no events. To add them: pedd add events');
    return 0;
  }
  const emitted = emittedIn(root, ws);
  const mine = events.filter((e) => (!opts.module || e.module === opts.module) && (!opts.missing || !emitted.has(e.event)));
  if (opts.json) {
    out(
      JSON.stringify(
        mine.map((e) => ({ ...e, emitted: emitted.get(e.event) ?? null })),
        null,
        2,
      ),
    );
    return 0;
  }
  for (const m of new Set(mine.map((e) => e.module))) {
    const of = mine.filter((e) => e.module === m);
    out(`${m} · ${of.filter((e) => emitted.has(e.event)).length} of ${of.length} emitted by the code`);
    for (const e of of) {
      out(`  ${emitted.has(e.event) ? green('✓') : yellow('○')} ${e.id} ${e.event} · ${e.trigger}`);
      for (const x of e.rules) out(`      ${ruleSays(x)}`);
      const completes = completedBy(events, e.event);
      if (completes.length) out(`      completes: ${completes.map((x) => x.task.template).join(' · ')}`);
    }
  }
  if (!mine.length) out(opts.missing ? 'The code emits every event.' : `No event in ${opts.module}.`);
  return 0;
}

export const eventsCommand: Command = {
  name: 'events',
  usage: `  pedd events [--module <module>] [--missing] [--root <dir>] [--json]
      What happens in the product, from each module's events.md: what each thing causes, which tasks it completes, and
      whether the code emits it. --missing: only those the code does not emit yet. For a product that has them (ARCH-39).`,
  run,
};
