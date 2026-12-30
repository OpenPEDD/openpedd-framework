// pedd among what a project is built with, at an exact version: the one everybody runs, and CI too (DEC-85).
import { VERSION } from './version.js';

export const PACKAGE = '@openpedd/cli';

/** The project's package.json with this version of pedd among what it is built with; null when there is nothing to change. */
export function withDependency(text: string, notes: string[]): string | null {
  const data = JSON.parse(text) as Record<string, Record<string, string> | undefined>;
  const at = ['dependencies', 'devDependencies'].find((k) => data[k]?.[PACKAGE]) ?? 'devDependencies';
  const now = data[at]?.[PACKAGE];
  if (now === VERSION) return null;
  if (now && !/^[\^~]?\d/.test(now)) {
    notes.push(`package.json takes ${PACKAGE} from \`${now.slice(0, 60)}\`: put "${VERSION}" there to have it from npm`);
    return null;
  }
  const list = { ...(data[at] ?? {}), [PACKAGE]: VERSION };
  data[at] = Object.fromEntries(Object.entries(list).sort(([a], [b]) => a.localeCompare(b)));
  const indent = text.match(/^([ \t]+)"/m)?.[1] ?? '  ';
  return `${JSON.stringify(data, null, indent)}\n`;
}
