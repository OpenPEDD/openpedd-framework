// events: what happens in the product and what each thing causes, module by module (FR-VEW-44, ARCH-39). Optional: a
// product that has no `events.md` has no such view.
import type { ProductEvent } from '../model/events.js';
import { closedBy, readEvents } from '../model/events.js';
import type { Spec } from '../model/spec.js';
import type { Loose, Matrix, View } from './common.js';
import { view } from './common.js';

const said = (e: ProductEvent): string =>
  e.effects
    .map((x) =>
      [
        `${x.does}: ${x.what}`,
        x.to && `to ${x.to}`,
        x.when,
        x.untilSays && `until ${x.untilSays}`,
        x.dropped.length && `dropped with ${x.dropped.join(', ')}`,
        x.if && `if ${x.if}`,
      ]
        .filter(Boolean)
        .join(' · '),
    )
    .join('; ');

export function build(model: Spec): { view: View; loose: Loose[] } {
  const { events } = readEvents(model);
  if (!events.length)
    return {
      view: view({
        empty: { artifact: 'Events', fill: 'an `events.md` in a module, with what happens in it and what each thing causes: `pedd add events`' },
      }),
      loose: [],
    };
  const modules = [...new Set(events.map((e) => e.module))];
  const matrix: Matrix[] = modules.map((m) => {
    const mine = events.filter((e) => e.module === m);
    return {
      id: `events:${m}`,
      title: m,
      group: 'events',
      rows: mine.map((e) => e.key),
      cols: ['When', 'Of', 'By', 'Causes', 'Closes'],
      cells: mine.map((e) => [
        e.when,
        e.of,
        e.by,
        said(e),
        closedBy(events, e.key)
          .map((x) => x.task.what)
          .join('; '),
      ]),
      at: mine[0].path,
      line: mine[0].line,
    };
  });
  // Each event whole, for whoever draws it otherwise: OpenPEDD Cloud.
  const nodes = events.map((e) => ({
    id: e.id,
    type: 'event',
    label: e.when,
    group: e.module,
    at: e.path,
    line: e.line,
    key: e.key,
    of: e.of || undefined,
    by: e.by,
    effects: e.effects,
    closes: closedBy(events, e.key).map((x) => ({ event: x.event.id, what: x.task.what })),
  }));
  return { view: view({ sources: events.map((e) => e.path), nodes, matrix }), loose: [] };
}
