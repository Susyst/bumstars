import { Client } from "@colyseus/sdk";
import type { FromServer, HeroProfile } from "@bumstars/shared";
import { RemoteSession } from "./remote_session.ts";

const KEY = "bumstars.token";
const PATIENCE = 2500;

/** The game server: knows your account and opens rooms. */
export class Online {
  private constructor(private readonly token: string) {}

  /** Nothing comes back when this page has no server. */
  static async find(): Promise<Online | undefined> {
    try {
      const health = await fetch("/api/health", { signal: AbortSignal.timeout(PATIENCE) });
      if (!health.ok || !health.headers.get("content-type")?.includes("json")) return undefined;
      const saved = localStorage.getItem(KEY);
      if (saved && (await new Online(saved).request("GET", "/heroes")).ok) return new Online(saved);
      const { token } = (await (await fetch("/api/accounts", { method: "POST" })).json()) as { token?: string };
      if (!token) return undefined;
      localStorage.setItem(KEY, token);
      return new Online(token);
    } catch (problem) {
      console.warn("No game server, playing offline:", problem);
      return undefined;
    }
  }

  request(method: string, path: string, body?: unknown): Promise<Response> {
    return fetch(`/api${path}`, { method, headers: { authorization: `Bearer ${this.token}`, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
  }

  /** In development, Vite passes everything under /rooms on to the server. */
  openSession(place: string, hero: HeroProfile, onWait: (waiting: FromServer["waiting"]) => void): Promise<RemoteSession> {
    const client = new Client(location.origin + (import.meta.env.DEV ? "/rooms" : ""));
    client.auth.token = this.token;
    return RemoteSession.open(client, place, hero, onWait);
  }
}
