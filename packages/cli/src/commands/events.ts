// `pedd events`: what happens in the product, what each thing causes, and whether the code tells it (ARCH-39).
import { closedBy, readEvents, readSpec } from '@openpedd/reader';
import { readFiles } from '@openpedd/reader/files';
import { readWorkspace } from '../lib/workspace.js';
import { toldBy } from '../sources.js';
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
  const told = toldBy(root, ws);
  const mine = events.filter((e) => (!opts.module || e.module === opts.module) && (!opts.missing || !told.has(e.key)));
  if (opts.json) {
    out(
      JSON.stringify(
        mine.map((e) => ({ ...e, told: told.get(e.key) ?? null })),
        null,
        2,
      ),
    );
    return 0;
  }
  for (const m of new Set(mine.map((e) => e.module))) {
    const of = mine.filter((e) => e.module === m);
    out(`${m} · ${of.filter((e) => told.has(e.key)).length} of ${of.length} told by the code`);
    for (const e of of) {
      out(`  ${told.has(e.key) ? green('✓') : yellow('○')} ${e.id} ${e.key} · ${e.when}`);
      for (const x of e.effects)
        out(
          `      ${x.does}: ${[x.what, x.to && `to ${x.to}`, x.when, x.untilSays && `until ${x.untilSays}`, x.dropped.length && `dropped with ${x.dropped.join(', ')}`, x.if && `if ${x.if}`].filter(Boolean).join(' · ')}`,
        );
      const closes = closedBy(events, e.key);
      if (closes.length) out(`      closes: ${closes.map((x) => x.task.what).join(' · ')}`);
    }
  }
  if (!mine.length) out(opts.missing ? 'The code tells every event.' : `No event in ${opts.module}.`);
  return 0;
}

export const eventsCommand: Command = {
  name: 'events',
  usage: `  pedd events [--module <module>] [--missing] [--root <dir>] [--json]
      What happens in the product, from each module's events.md: what each thing causes, which tasks it closes, and
      whether the code tells it. --missing: only those the code does not tell yet. For a product that has them (ARCH-39).`,
  run,
};
