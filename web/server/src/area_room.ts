import { type AuthContext, type Client, Room, ServerError } from "@colyseus/core";
import { Hub, Match, openPlace, performHeroAction, PLACES, STEPS_PER_UPDATE, TICK } from "@bumstars/shared";
import type { Accounts } from "./accounts.ts";
import { checkHeroAction, checkJoin } from "./checks.ts";
import type { Heroes } from "./heroes.ts";
import { Visitor } from "./visitor.ts";

const MOST_IN_CITY = 24;
const RAID_TEAM = 3;
/** How long a fight waits for more people before bots fill the empty places. */
const WAIT_SECONDS = 10;
/** After a hiccup, time that is lost stays lost. */
const MOST_STEPS = 10;
const MOST_MESSAGES_PER_SECOND = 90;

/** One running area on the server. It has the last word on everything; browsers only send commands. */
export class AreaRoom extends Room {
  static services: { accounts: Accounts; heroes: Heroes };
  static waitSeconds = WAIT_SECONDS;
  private place = "hub";
  private match?: Match;
  private waited = 0;
  private lastSecond = -1;
  private unused = 0;
  private steps = 0;
  private readonly visitors = new Map<string, Visitor>();

  override onCreate(options: unknown): void {
    const join = checkJoin(options);
    if (!join) throw new ServerError(400, "Unknown place");
    this.place = join.place;
    this.patchRate = null;
    this.maxMessagesPerSecond = MOST_MESSAGES_PER_SECOND;
    this.maxClients = this.place === "hub" ? MOST_IN_CITY : PLACES[this.place].fighters ?? RAID_TEAM;
    this.onMessage("commands", (client, codes: unknown) => this.visitors.get(client.sessionId)?.controller.receive(codes));
    this.onMessage("act", (client, action: unknown) => this.act(this.visitors.get(client.sessionId), action));
    if (this.place === "hub") this.begin();
    // The room's own clock also ticks at other moments, so the time between two calls is measured here.
    let last = performance.now();
    this.setSimulationInterval(() => {
      const now = performance.now();
      this.advance((now - last) / 1000);
      last = now;
    }, 1000 * TICK);
  }

  override async onAuth(_client: Client, _options: unknown, { token }: AuthContext): Promise<{ account: string }> {
    const account = await AreaRoom.services.accounts.find(token);
    if (!account) throw new ServerError(401, "Unknown account");
    return { account };
  }

  override async onJoin(client: Client, options: unknown, auth: { account: string }): Promise<void> {
    const join = checkJoin(options);
    const loan = join && await AreaRoom.services.heroes.borrow(auth.account, join.hero, () => { const visitor = this.visitors.get(client.sessionId); if (visitor) visitor.heroChanged = true; });
    if (!loan) throw new ServerError(404, "Unknown character");
    const isHere = [...this.visitors.values()].some((visitor) => visitor.hero === loan.hero), isLate = this.match !== undefined && this.place !== "hub";
    if (isHere || isLate) {
      await loan.giveBack();
      throw new ServerError(409, isHere ? "This character is already here" : "This match has already started");
    }
    const visitor = new Visitor(client, loan.hero, loan.giveBack);
    this.visitors.set(client.sessionId, visitor);
    this.lastSecond = -1;
    this.match?.join(visitor.seat);
  }

  override async onLeave(client: Client): Promise<void> {
    const visitor = this.visitors.get(client.sessionId);
    if (!visitor) return;
    this.visitors.delete(client.sessionId);
    this.match?.leave(visitor.seat);
    await visitor.giveBack();
  }

  private begin(): void {
    this.match = new Match(openPlace(this.place));
    this.match.start([...this.visitors.values()].map((visitor) => visitor.seat));
    if (this.place !== "hub") void this.lock();
  }

  private advance(seconds: number): void {
    if (!this.match) {
      this.wait(seconds);
      return;
    }
    this.unused = Math.min(this.unused + seconds, TICK * MOST_STEPS);
    while (this.unused >= TICK) {
      this.unused -= TICK;
      this.match.step();
      this.steps += 1;
      if (this.steps % STEPS_PER_UPDATE === 0) this.sendWorld(this.match);
    }
  }

  private wait(seconds: number): void {
    if (this.visitors.size === 0) return;
    this.waited += seconds;
    const left = Math.max(0, Math.ceil(AreaRoom.waitSeconds - this.waited));
    if (left === 0 || this.visitors.size >= this.maxClients) this.begin();
    else if (left !== this.lastSecond) for (const visitor of this.visitors.values()) visitor.tell("waiting", { seconds: left, players: this.visitors.size });
    this.lastSecond = left;
  }

  private sendWorld(match: Match): void {
    const events = match.takeEvents();
    for (const visitor of this.visitors.values()) visitor.update(match, this.place, events);
  }

  /** Menus only work in the city. */
  private act(visitor: Visitor | undefined, wish: unknown): void {
    const action = checkHeroAction(wish), mode = this.match?.mode;
    if (!visitor || !action || !(mode instanceof Hub)) return;
    if (performHeroAction(visitor.hero, action) && visitor.seat.fighter?.alive) mode.refresh(this.match!, visitor.seat);
    visitor.heroChanged = true;
  }
}
