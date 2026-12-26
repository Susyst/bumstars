import { type Command, type Controller, decodeCommand, type Fighter, idle } from "@bumstars/shared";

/** More waiting commands than this means that the player is behind. The oldest go first. */
const MOST_WAITING = 12;

/** Plays the commands of a distant player, one for each step. Sending more doesn't make anybody faster. */
export class NetworkController implements Controller {
  /** The number of the last command that was used. */
  sequence = 0;
  private readonly waiting: { sequence: number; command: Command }[] = [];
  private latest = idle();

  receive(codes: unknown): void {
    if (!Array.isArray(codes)) return;
    for (const code of codes.slice(0, MOST_WAITING)) {
      const next = decodeCommand(code);
      if (next && next.sequence > (this.waiting.at(-1)?.sequence ?? this.sequence)) this.waiting.push(next);
    }
    while (this.waiting.length > MOST_WAITING) this.keepPresses(this.waiting.shift()!.command, this.waiting[0].command);
  }

  private keepPresses(from: Command, to: Command): void {
    to.jump ||= from.jump;
    to.dodge ||= from.dodge;
    to.super ||= from.super;
  }

  think(_fighter: Fighter, command: Command): void {
    const next = this.waiting.shift();
    if (next) {
      this.sequence = next.sequence;
      this.latest = next.command;
    }
    // When nothing has arrived yet, keys count as still held down, but presses don't repeat.
    Object.assign(command, this.latest, next ? {} : { jump: false, dodge: false, super: false });
  }
}
