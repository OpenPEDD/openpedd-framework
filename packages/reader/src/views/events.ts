// events: what happens in the product and what each thing causes, module by module (FR-VEW-44, ARCH-39). Optional: a
// product that has no `events.md` has no such view.
import { completedBy, readEvents, ruleSays } from '../model/events.js';
import type { Spec } from '../model/spec.js';
import type { Loose, Matrix, View } from './common.js';
import { view } from './common.js';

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
      rows: mine.map((e) => e.event),
      cols: ['Trigger', 'Actor', 'Subject', 'Rules', 'Completes'],
      cells: mine.map((e) => [
        e.trigger,
        e.actor,
        e.subject,
        e.rules.map(ruleSays).join('; '),
        completedBy(events, e.event)
          .map((x) => x.task.template)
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
    label: e.trigger,
    group: e.module,
    at: e.path,
    line: e.line,
    event: e.event,
    actor: e.actor,
    subject: e.subject,
    rules: e.rules,
    completes: completedBy(events, e.event).map((x) => ({ event: x.event.id, template: x.task.template })),
  }));
  return { view: view({ sources: events.map((e) => e.path), nodes, matrix }), loose: [] };
}
