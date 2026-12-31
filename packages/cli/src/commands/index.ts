// The commands of `pedd`, in the order `pedd help` lists them. A new command is a file of commands/ and a line here.
import { addCommand } from './add.js';
import { affectedCommand } from './affected.js';
import { branchCommand } from './branch.js';
import { checkCommand } from './check.js';
import type { Command } from './command.js';
import { compareCommand } from './compare.js';
import { draftCommand } from './draft.js';
import { eventsCommand } from './events.js';
import { initCommand } from './init.js';
import { installCommand } from './install.js';
import { lockCommand } from './lock.js';
import { piecesCommand } from './pieces.js';
import { questionsCommand } from './questions.js';
import { readCommand } from './read.js';
import { rulesCommand } from './rules.js';
import { sizeCommand } from './size.js';
import { statusCommand } from './status.js';
import { stepCommand } from './step.js';
import { taskCommand } from './task.js';
import { timeCommand } from './time.js';
import { updateCommand } from './update.js';
import { viewCommand } from './view.js';

export const COMMANDS: Command[] = [
  checkCommand,
  lockCommand,
  viewCommand,
  draftCommand,
  affectedCommand,
  compareCommand,
  statusCommand,
  rulesCommand,
  readCommand,
  questionsCommand,
  taskCommand,
  eventsCommand,
  initCommand,
  addCommand,
  updateCommand,
  branchCommand,
  stepCommand,
  timeCommand,
  sizeCommand,
  piecesCommand,
  installCommand,
];
