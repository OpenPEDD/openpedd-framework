import { readFileSync } from 'node:fs';

/** The version of this package, read from it: a number written by hand was left behind once. */
export const VERSION: string = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;
