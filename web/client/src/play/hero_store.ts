import { HeroProfile, type Look, type SavedHero } from "@bumstars/shared";

/** Where a player's characters are kept. */
export interface HeroStore {
  /** Shown on the title screen, so that people know where their characters live. */
  readonly note: string;
  list(): Promise<HeroProfile[]>;
  create(name: string, look: Look, weapon: string): Promise<HeroProfile>;
  remove(hero: HeroProfile): Promise<void>;
}

const KEY = "bumstars.heroes";

/** Keeps characters in this browser. */
export class LocalHeroStore implements HeroStore {
  readonly note = "Your characters are saved in this browser.";
  private heroes: HeroProfile[] = [];

  async list(): Promise<HeroProfile[]> {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Partial<SavedHero>[];
      this.heroes = saved.map((hero) => this.watch(HeroProfile.load(hero)));
    } catch (problem) {
      console.warn("Could not read the saved characters:", problem);
    }
    return [...this.heroes];
  }

  async create(name: string, look: Look, weapon: string): Promise<HeroProfile> {
    const hero = this.watch(new HeroProfile(crypto.randomUUID?.() ?? String(Date.now()), name, look, weapon));
    this.heroes.push(hero);
    this.save();
    return hero;
  }

  async remove(hero: HeroProfile): Promise<void> {
    this.heroes = this.heroes.filter((one) => one !== hero);
    this.save();
  }

  /** Every change is saved right away. */
  private watch(hero: HeroProfile): HeroProfile {
    hero.onChange = () => this.save();
    return hero;
  }

  private save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.heroes));
    } catch (problem) {
      console.warn("Could not save:", problem);
    }
  }
}
