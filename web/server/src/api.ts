import express, { type NextFunction, type Request, type Response, Router } from "express";
import type { Accounts } from "./accounts.ts";
import { checkHeroId, checkNewHero } from "./checks.ts";
import type { Heroes } from "./heroes.ts";
import { RateLimit } from "./rate_limit.ts";

const ACCOUNTS_PER_MINUTE = 20;
const REQUESTS_PER_MINUTE = 240;

/** The web API: making an account, and listing, making and deleting characters. */
export function api(accounts: Accounts, heroes: Heroes): Router {
  const router = Router(), newAccounts = new RateLimit(ACCOUNTS_PER_MINUTE), requests = new RateLimit(REQUESTS_PER_MINUTE);
  router.use(express.json({ limit: "8kb" }));
  router.use((request, response, next) => (requests.allows(request.ip) ? next() : void response.status(429).json({ error: "Too many requests" })));

  router.get("/health", (_request, response) => { response.json({ ok: true }); });

  router.post("/accounts", async (request, response) => {
    if (!newAccounts.allows(request.ip)) response.status(429).json({ error: "Too many new accounts" });
    else response.status(201).json({ token: await accounts.create() });
  });

  router.use("/heroes", async (request, response, next) => {
    const account = await accounts.find(request.get("authorization")?.replace(/^Bearer /, ""));
    if (!account) return void response.status(401).json({ error: "Unknown account" });
    response.locals.account = account;
    next();
  });

  router.get("/heroes", async (_request, response) => { response.json(await heroes.list(response.locals.account)); });

  router.post("/heroes", async (request, response) => {
    const wish = checkNewHero(request.body);
    if (!wish) return void response.status(400).json({ error: "That is not a character" });
    const hero = await heroes.create(response.locals.account, wish.name, wish.look, wish.weapon);
    if (hero) response.status(201).json(hero);
    else response.status(409).json({ error: "You have no free places for characters" });
  });

  router.delete("/heroes/:id", async (request, response) => {
    const id = checkHeroId(request.params.id);
    response.sendStatus(id && await heroes.remove(response.locals.account, id) ? 204 : 404);
  });

  router.use((_request, response) => { response.status(404).json({ error: "Not found" }); });
  router.use((problem: { status?: number }, _request: Request, response: Response, _next: NextFunction) => {
    const status = problem.status && problem.status < 500 ? problem.status : 500;
    if (status === 500) console.error(problem);
    response.status(status).json({ error: status === 500 ? "Something went wrong" : "Bad request" });
  });
  return router;
}
