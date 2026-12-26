# Bumstars (three.js)

Third-person 3D brawler: TypeScript everywhere, three.js client, Node server. Read this before changing code.

## Commands

- `npm run dev`: server on 2567 and client on 5173. `npm run build` then `npm start`: everything on 2567
- `npm run build:offline`: the whole game in one HTML file, `client/dist-offline/index.html`
- `npm run check` (types) and `npm test` (rules, maps, progress, server)
- `npx tsx tools/balance.ts 12`: bots play every PvP map and score every weapon. `npx tsx tools/raids.ts 6` does raids
- Models: `python3 tools/models/build_things.py`, `scenery.py` (needs Blender's `bpy`) and `build_fighters.py ANIMATION_FILE` write to `build/models`, then `npx tsx tools/pack_models.ts build/models`
- Sounds: `python3 tools/make_sounds.py`

## Code rules

1. **One job per class, one class per file**, with a one-line summary. Short functions, full names. Comments explain why.
2. **Extend, don't branch.** A new weapon behaviour, super, controller or mode is a new subclass. Never `if (weapon === "great_axe")`.
3. **Numbers live in `shared/data/*.json`.** Colours are in `paints.json`.
4. **`shared` never imports from `client` or `server`** and never touches the DOM. Server and browser run the same rules.
5. **The client only draws.** It sees plain `WorldState` data and `MatchEvent`s through a `Session`, and sends `Command`s and `HeroAction`s. It never changes a fighter.
6. **The server believes nothing.** Everything a player sends goes through `server/src/checks.ts`.
7. **Test and commit each step separately.**

## Structure

| Folder | Holds |
|---|---|
| `shared/src/fight` | `Match`, `Fighter`, `Body` (movement), weapons, supers, controllers |
| `shared/src/level` | Terrain height (FastNoiseLite), solids, pathfinding (Recast) |
| `shared/src/maps` | One file per map, built with `MapBuilder` |
| `shared/src/modes` | Rules of an area: hub, free-for-all, raid |
| `shared/src/progress` | Heroes, levels, gear, skill tree, looks |
| `shared/src/net` | `WorldState`: what a client is told |
| `client/src/play` | Game flow, camera, controls, sessions (local and remote) |
| `client/src/render`, `world`, `fighters`, `fx` | Drawing |
| `client/src/ui` | Menus and HUD in plain HTML and CSS |
| `server/src` | Express API, Colyseus rooms, hero storage in PostgreSQL |

## How to add things

- **Weapon:** an entry in `weapons.json` and `gear.json`, a recipe in `tools/models/weapons.py`.
- **Map:** a file in `shared/src/maps`, a line in its `index.ts`, an entry in `places.json`, a gate in `hub.ts`. `maps.test.ts` checks that everything can be reached.
- **Skill, cube, twist, robot:** an entry in its JSON file.
- **Prop:** a recipe in `tools/models/props.py` or `scenery.py`.

## Conventions

Metres, y up. Yaw 0 looks along +z. Props face +z and stand at y 0. Bows shoot along +x, arrows fly along -z.
`await loadNavigation()` once before the first `Match`.

## Art direction

Comic heroes like Marvel Rivals in a bright city with colours like Smash Legends. Never grey, gloomy, chibi or neon.
Smooth figures with a clear jaw, flat wedge-shaped chests, chins up. Two flat tones of light, ink outlines.
All models come from the recipes in `tools/models`; don't add downloaded ones.

## Pitfalls

- Things that appear for the first time freeze the game while the driver prepares them. `AreaView.rehearse` shows every effect once behind the loading screen, so add new ones there. Keep materials for the whole game.
- One NaN in a mesh normal turns the whole picture black, because the glow spreads it.
- Fine paths need fine cells: `CELL` in `navigation.ts` above 0.3 breaks the stairs.
- gltfpack needs `-kv -noq`: texture places hold each point's rest position, and rounding breaks the paint.
- The offline file runs from `file://`, so nothing may be fetched. Assets are inlined by Vite.
