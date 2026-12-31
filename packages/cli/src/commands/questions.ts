// `pedd questions`: what the eight what-ifs ask of the whole product, and how this one answers (FR-WSP-27).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { templateDir } from '../init.js';
import { readWorkspace } from '../lib/workspace.js';
import type { State } from '../questions.js';
import { byCost, readSheet, SHEET, unanswered, withQuestions } from '../questions.js';
import type { Command, Io } from './command.js';
import { green, options, red, yellow } from './command.js';

/** Long answers are read in the sheet: here, how they begin. */
const short = (s: string) => (s.length > 160 ? `${s.slice(0, 159).trimEnd()}…` : s);

/** In the order a person has to look at them. */
const SAID: [State, string, (s: string) => string][] = [
  ['missing', 'Known to be missing', red],
  ['partly', 'Kept in part', yellow],
  ['open', 'With no answer', red],
  ['unproved', 'Answered, with no proof', yellow],
  ['old', 'Seen outside, too long ago', yellow],
];

function run(args: string[], { cwd, out }: Io): number {
  const { opts } = options(args, ['root'], ['write', 'json']);
  const root = resolve(cwd, opts.root || '.');
  const { spec } = readWorkspace(root);
  const path = `${spec}/${SHEET}`;
  const file = join(root, path);
  let text = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (opts.write) {
    const after = withQuestions(text ?? readFileSync(join(templateDir(), 'spec', SHEET), 'utf8'));
    if (after !== text) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, after);
      out(green(`✓ ${path} ${text === null ? 'created' : 'has the questions it lacked'}`));
    }
    text = after;
  }
  // With no sheet everything is open: the list is still of use.
  const { rows, own } = readSheet(root, spec, text);
  const all = byCost(rows ?? unanswered());
  if (opts.json) {
    out(JSON.stringify({ sheet: text === null ? null : path, questions: all, own: own.map((o) => o.key) }, null, 2));
    return 0;
  }
  if (text === null) out(yellow(`! ${path} is not there: --write brings it`));
  for (const [state, title, color] of SAID) {
    const these = all.filter((r) => r.state === state);
    if (!these.length) continue;
    out(color(`\n${title} (${these.length})`));
    for (const r of these) {
      out(`  ${r.costs.padEnd(7)}${r.key.padEnd(15)}${r.asks}`);
      out(`  ${''.padEnd(22)}${state === 'open' ? `${r.askedIn} · look at: ${r.seenIn}` : short(r.why ?? '')}`);
    }
  }
  const n = (s: State) => all.filter((r) => r.state === s).length;
  out(
    `\n${n('answered')} answered · ${n('not applicable')} do not apply · ${n('partly')} in part · ${n('missing')} missing · ${n('open') + n('unproved') + n('old')} to look at, of ${all.length}`,
  );
  return 0;
}

export const questionsCommand: Command = {
  name: 'questions',
  usage: `  pedd questions [--write] [--json] [--root <dir>]
      What the eight what-ifs ask of the whole product (ARCH-46): what is missing, has no answer or no proof, by what it
      costs: data, money, access, stop. --write brings the sheet, and the questions a new version adds.`,
  run,
};
