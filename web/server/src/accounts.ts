import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Database } from "./database.ts";

const hash = (token: string): string => createHash("sha256").update(token).digest("hex");

/** Players without passwords: each browser keeps a secret token. Only its hash is stored. */
export class Accounts {
  constructor(private readonly database: Database) {}

  async create(): Promise<string> {
    const token = randomBytes(32).toString("base64url");
    await this.database.query("INSERT INTO accounts (id, token_hash) VALUES ($1, $2)", [randomUUID(), hash(token)]);
    return token;
  }

  /** The id of the account that a token belongs to. */
  async find(token: unknown): Promise<string | undefined> {
    if (typeof token !== "string" || token.length > 100) return undefined;
    const [account] = await this.database.query<{ id: string }>("SELECT id FROM accounts WHERE token_hash = $1", [hash(token)]);
    return account?.id;
  }
}
