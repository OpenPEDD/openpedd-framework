// `pedd read`: a rule or a document of the framework, at the version this project has installed (FR-WSP-24).
import { UsageError } from '../lib/errors.js';
import { guides, readGuide } from '../library.js';
import type { Command, Io } from './command.js';
import { options } from './command.js';

function run(args: string[], { out }: Io): number {
  const { rest } = options(args, [], []);
  if (!rest.length) {
    for (const g of guides()) out(`${g.name.padEnd(28)}${(g.ids.length > 1 ? `${g.ids[0]}…` : (g.ids[0] ?? '')).padEnd(10)}${g.description}`);
    return 0;
  }
  for (const asked of rest) {
    const text = readGuide(asked);
    if (text === null) throw new UsageError(`OpenPEDD has no document \`${asked}\`: pedd read lists them`);
    out(text);
  }
  return 0;
}

export const readCommand: Command = {
  name: 'read',
  usage: `  pedd read [<name|ID> …]
      A document of OpenPEDD, or one of its rules, as the installed version says it, with no network: pedd read sectors,
      pedd read RULE-41. With no name, the list of them.`,
  run,
};
