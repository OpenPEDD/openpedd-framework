// What a branch changed in the product against what it changed in the definition, for the check `written` (DEC-87).
import { gitOut } from './lib/git.js';
import type { Workspace } from './lib/workspace.js';
import { isTestFile } from './lock.js';
import { changedPaths } from './sources.js';

export interface Written {
  /** The code of the product the branch changed: no test, story, script nor text. */
  code: string[];
  /** The documents that say what it does, changed too. */
  documents: string[];
  /** Every document of the spec it changed, but those of the developments. */
  spec: string[];
  /** Why a change leaves what it does as it was, as a commit says it. */
  reasons: string[];
  /** A path of the spec as it was when the branch left the base. */
  before: (path: string) => string | null;
}

const CODE = /\.(tsx?|jsx?|mts|mjs|py|go|rb|vue|svelte|sql)$/;
const ASIDE =
  /\.(stories|config|d)\.[cm]?[jt]sx?$|(^|\/)(scripts|e2e|stories|mocks|fixtures|seeds?|generated|\.storybook|node_modules|dist)\/|\.gen\.[jt]s$|(^|\/)seed\.sql$/;
/** Where what a product does is written: its modules, and what several of them share. */
const SAYS = /^(modules\/|foundations\/(domain|rules|business-map)\/|foundations\/use-cases\.md)/;
const REASON = /^Definition: as it was[,:.](.*)$/gim;

/** Null when there is nothing to compare with. */
export function writtenSince(root: string, ws: Workspace, against: string): Written | null {
  const from = gitOut(root, ['merge-base', against, 'HEAD'])?.trim();
  const changed = from ? changedPaths(root, from) : null;
  if (!from || !changed) return null;
  const folders = ((ws.data.components ?? []) as { path?: string }[]).map((c) => c.path?.replace(/^\.\/|\/$/g, '')).filter(Boolean) as string[];
  const ours = (p: string) => /(^|\/)migrations\/.*\.sql$/.test(p) || !folders.length || folders.some((f) => p.startsWith(`${f}/`));
  const spec = `${ws.spec}/`;
  const paths = [...changed].sort();
  const log = gitOut(root, ['log', '--no-merges', '--format=%B', `${from}..HEAD`]) ?? '';
  return {
    code: paths.filter((p) => CODE.test(p) && !p.startsWith(spec) && !ASIDE.test(p) && !isTestFile(p) && ours(p)),
    documents: paths.filter((p) => p.startsWith(spec) && SAYS.test(p.slice(spec.length)) && /\.md$/.test(p)),
    spec: paths.filter((p) => p.startsWith(spec) && !p.startsWith(`${spec}changes/`) && /\.md$/.test(p)),
    reasons: [...log.matchAll(REASON)].map((m) => m[1].trim()).filter(Boolean),
    before: (path) => gitOut(root, ['show', `${from}:./${path}`]),
  };
}
