// pedd check, `kept-up`: a project that has pedd among its dependencies follows the version it installed (FR-WSP-25): its agents
// are told to use OpenPEDD, as that version says, and its files are those of that version. `pedd update` leaves it so.
import type { Spec } from '@openpedd/reader';
import type { Check, Context, Finding } from './index.js';

/** What `kept-up` compares; null in a project that has no pedd of its own. */
export interface KeptUp {
  /** The version that runs, and the one the project's files were last brought to. */
  version: string;
  files: string | null;
  /** Our block, as this version writes it and as the project has it; null when it has none. */
  block: string;
  agents: string | null;
  /** Whether CLAUDE.md reads AGENTS.md. */
  claude: boolean;
}

function keptUpCheck(_: Spec, { keptUp }: Context) {
  const failures: Finding[] = [];
  if (!keptUp) return { failures, warnings: [] };
  const { version, files, block, agents, claude } = keptUp;
  const say = (path: string, what: string) => failures.push({ path, message: `${what}: run pedd update` });
  if (agents === null) say('AGENTS.md', 'it does not tell the agents to work with OpenPEDD');
  else if (agents !== block) say('AGENTS.md', `what it says of OpenPEDD is not that of ${version}`);
  if (!claude) say('CLAUDE.md', 'it does not read AGENTS.md, so Claude Code starts without OpenPEDD');
  // A template copied by hand has no manifest: its instructions already say of which version it is.
  if (files !== null && files !== version) say('.pedd/manifest.json', `the files of OpenPEDD are at ${files}, and the pedd installed is ${version}`);
  return { failures, warnings: [] };
}

export const keptUp: Check = {
  name: 'kept-up',
  summary: 'a project with pedd among its dependencies whose AGENTS.md, CLAUDE.md or files are not those of its version (pedd update)',
  run: keptUpCheck,
};
