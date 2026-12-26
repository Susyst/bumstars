# Bumstars

Third-person 3D brawler in Godot 4.7: short PvP matches and co-op PvE, reached through gates in a hub city.
Read this before changing code. The rules exist so the game stays easy to change.

## Commands

- Play: open the folder in Godot 4.7.2 or newer and press F5
- Import after adding assets: `godot --headless --import .`
- Tests: `godot --headless --path . -s tests/run_tests.gd` (add `-- test_raid` to run one)
- Pictures of an area while bots play: `godot --path . tools/screenshot.tscn -- <hub|arena|raid> <folder> <seconds>`
- One-file browser build: `godot --headless --export-release Web build/web/index.html`, then
  `python3 tools/web/pack_offline.py build/web build/Bumstars.html`
- Balance: `godot --headless --path . -s tools/balance.gd -- 10` plays ten bot matches and scores every character
- Rebuild models: `python3 tools/models/build_things.py` and `build_fighters.py ANIMATION_FILE`. Grain texture: `make_textures.py`. Sounds: `python3 tools/make_sounds.py`

## Code rules

1. **Object-oriented, one job per class, one class per file.** Every script has a `class_name` and a one-line `##` summary.
2. **Extend, don't branch.** New weapon type, super, map piece, controller or game mode means a new subclass. Never add `if hero == "rook"` checks.
3. **Numbers live in data, not code.** Heroes and weapons are `.tres` files in `data/`. Colours are in `data/paints.json`. Maps are JSON files in `maps/`.
4. **Keep classes apart.** Children report upward with signals. UI reads the game and never changes it.
5. **Readable first.** Typed GDScript, clear full names, short functions. Comments explain why, not what.
6. **Never load player-made content as `.tres` or `.tscn`.** Those can run code. That's why maps are JSON.
7. **Test and commit each step separately.** Don't mix a refactor with a new feature.

## Structure

| Folder | Holds |
|---|---|
| `src/core` | `Game` (switches areas), `Arena` (one running area), `Surfaces` (materials), `Palette` (UI colours), shared helpers |
| `src/data` | Resource classes that describe fighters and weapons |
| `src/fighters` | `Fighter` and its parts: health, visuals |
| `src/controllers` | Who drives a fighter: player, bot or monster. They only fill in a `FighterCommand` |
| `src/combat` | Weapons, projectiles, hits and supers |
| `src/world` | Map loader, map pieces, pickups, energy wall |
| `src/modes` | Rules for each area: hub, free-for-all, raid |
| `src/ui` | HUD |
| `tools/models` | Python recipes that build every fighter, weapon and prop |
| `data`, `maps`, `shaders`, `assets`, `tests` | Content and tests |

Everything that fights is a `Fighter`. Everything that can be hit has `take_hit(hit: Hit)`.
Online play will plug in as another controller, so fighters must only ever act on a `FighterCommand`.

## How to add things

- **Character** (players pick one at the start and keep it; there are no classes): a recipe class in `tools/models/characters.py`, a weapon and a fighter `.tres` in `data/`, and its id in `Roster.HERO_IDS`.
- **Map:** a JSON file in `maps/`. Each piece names its `type`; the types are listed in `src/world/map_loader.gd`.
- **Map piece:** a `MapPiece` subclass in `src/world/pieces`, added to that list.

## Art direction

Comic-book heroes like Marvel Rivals in a bright futuristic city with colours like Smash Legends. Not chibi, not see-through neon, never grey or gloomy.

- Every model is made by the recipes in `tools/models`. Don't add downloaded models.
- Models carry their paint in the mesh, so one material (`Surfaces.painted()`) draws them all.
- Each paint in `data/paints.json` names its surface (cloth, metal, skin...), which sets its shine, grain and wear.
- Fighters have heroic, exaggerated shapes: a large head with chunky hair (`Head.hair`), a wedge-shaped torso, big hands and boots, and one or two huge features each, such as a cape, scarf or gauntlet.
- Chests are one flat-fronted wedge (`Sculptor.torso`). Two separate chest shapes read as breasts.
- Faces are lively: large eyes, bold brows, a smirk or grin, a clear jaw. `ProudHead` keeps the chin up while animating.
- Light is comic-style (`toon_light.gdshaderinc`): one firm edge between light and shadow, rich coloured shadows, ink outlines. No sharp facets, scratches or grime.
- Eyes, brows and mouths are drawings laid on the skin (`Head._patch`), so they always follow the face.
- Fighters stand out: strong silhouettes, dark outlines, saturated colours. Buildings stay pale and warm.

## Pitfalls

- Freezes: browsers prepare a material the first time it is drawn. `Rehearsal` shows everything once behind the loading screen, so add new effects to `Effects.EFFECTS`. Keep materials in a static variable, or they get prepared again.
- `HitStop`-style time freezes were removed on purpose: players took them for lag.
- The browser build uses the Compatibility renderer and has no Voxel Tools, so only desktop can dig into boulders.
- Exported `PackedStringArray` fields in `.tres` files load empty in the browser build. Use `Array[String]`.
- A `MultiMesh` needs `use_colors` as well as `use_custom_data`, or browsers get no custom data.

## Skills

`.claude/skills` holds 24 skills from [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills)
(commit 2edd54a). Use them for Godot, shaders, game feel, level design and browser playtests. Where they differ from this file, this file wins.

## Libraries

Jolt, FastNoiseLite, Recast navmeshes and meshoptimizer LODs come with Godot. Terrain3D, Voxel Tools and Effekseer
are in `addons/`. Animations come from Mesh2Motion (CC0). Licences are in `licenses/`.
