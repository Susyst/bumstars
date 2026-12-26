import { HeroProfile, type Look, type SavedHero } from "@bumstars/shared";
import type { HeroStore } from "./hero_store.ts";
import type { Online } from "./online.ts";

/** Characters that live on the server. */
export class RemoteHeroStore implements HeroStore {
  readonly note = "Online. Your characters are saved on the server.";

  constructor(private readonly online: Online) {}

  async list(): Promise<HeroProfile[]> {
    return ((await this.ask("GET", "/heroes")) as SavedHero[]).map((saved) => HeroProfile.load(saved));
  }

  async create(name: string, look: Look, weapon: string): Promise<HeroProfile> {
    return HeroProfile.load((await this.ask("POST", "/heroes", { name, look, weapon })) as SavedHero);
  }

  async remove(hero: HeroProfile): Promise<void> {
    await this.ask("DELETE", `/heroes/${hero.id}`);
  }

  private async ask(method: string, path: string, body?: unknown): Promise<unknown> {
    const response = await this.online.request(method, path, body);
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    return response.status === 204 ? undefined : response.json();
  }
}
