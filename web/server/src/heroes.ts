import { randomUUID } from "node:crypto";
import { HeroProfile, type Look, type SavedHero } from "@bumstars/shared";
import type { Database } from "./database.ts";

export const MOST_HEROES = 4;
const SAVE_DELAY = 2000;

interface Loan { hero: HeroProfile; users: Set<() => void>; timer?: NodeJS.Timeout; saving: Promise<void> }

/** Keeps heroes in the database. While somebody plays one, all rooms share the same live hero, so nothing gets lost between rooms. */
export class Heroes {
  private readonly loans = new Map<string, Loan>();

  constructor(private readonly database: Database) {}

  async list(account: string): Promise<SavedHero[]> {
    const rows = await this.database.query<{ id: string; data: SavedHero }>("SELECT id, data FROM heroes WHERE account_id = $1 ORDER BY created_at", [account]);
    return rows.map((row) => this.loans.get(row.id)?.hero.toJSON() ?? row.data);
  }

  /** Nothing comes back when the account is full. */
  async create(account: string, name: string, look: Look, weapon: string): Promise<SavedHero | undefined> {
    const hero = new HeroProfile(randomUUID(), name, look, weapon).toJSON();
    const made = await this.database.query("INSERT INTO heroes (id, account_id, data) SELECT $1, $2, $3 WHERE (SELECT count(*) FROM heroes WHERE account_id = $2) < $4 RETURNING id", [hero.id, account, JSON.stringify(hero), MOST_HEROES]);
    return made.length > 0 ? hero : undefined;
  }

  async remove(account: string, id: string): Promise<boolean> {
    const gone = await this.database.query("DELETE FROM heroes WHERE id = $1 AND account_id = $2 RETURNING id", [id, account]);
    return gone.length > 0;
  }

  /** Borrows a hero to play with. onChange runs after every change. Call the returned function when done. */
  async borrow(account: string, id: string, onChange: () => void): Promise<{ hero: HeroProfile; giveBack: () => Promise<void> } | undefined> {
    const read = async () => (await this.database.query<{ data: SavedHero }>("SELECT data FROM heroes WHERE id = $1 AND account_id = $2", [id, account]))[0]?.data;
    let saved = await read();
    if (!saved) return undefined;
    // Another room may have saved just after the first look, so without a live hero look again.
    if (!this.loans.has(id)) saved = await read();
    const loan = this.loans.get(id) ?? this.lend(id, HeroProfile.load(saved));
    loan.users.add(onChange);
    return { hero: loan.hero, giveBack: () => this.giveBack(id, loan, onChange) };
  }

  private lend(id: string, hero: HeroProfile): Loan {
    const loan: Loan = { hero, users: new Set(), saving: Promise.resolve() };
    hero.onChange = () => {
      for (const tell of loan.users) tell();
      loan.timer ??= setTimeout(() => void this.save(loan), SAVE_DELAY);
    };
    this.loans.set(id, loan);
    return loan;
  }

  private async giveBack(id: string, loan: Loan, user: () => void): Promise<void> {
    loan.users.delete(user);
    await this.save(loan);
    if (loan.users.size === 0 && !loan.timer && this.loans.get(id) === loan) this.loans.delete(id);
  }

  /** One save after the other, so that an old one never overwrites a new one. */
  private save(loan: Loan): Promise<void> {
    clearTimeout(loan.timer);
    loan.timer = undefined;
    loan.saving = loan.saving
      .then(async () => { await this.database.query("UPDATE heroes SET data = $2, updated_at = now() WHERE id = $1", [loan.hero.id, JSON.stringify(loan.hero)]); })
      .catch((problem: unknown) => console.error("Could not save a hero:", problem));
    return loan.saving;
  }

  /** Before the server stops. */
  async saveAll(): Promise<void> {
    await Promise.all([...this.loans.values()].map((loan) => this.save(loan)));
  }
}
