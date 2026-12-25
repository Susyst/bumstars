# Bumstars

Third-person 3D brawler in Godot 4.7: short PvP matches and co-op PvE, reached through portals in a hub.
Read this before changing code. The rules exist so the game stays easy to change.

## Commands

- Play: open the folder in Godot 4.7.2 or newer and press F5
- Import after adding assets: `godot --headless --import .`
- Tests: `godot --headless --path . -s tests/run_tests.gd`

## Code rules

1. **Object-oriented, one job per class, one class per file.** Every script has a `class_name` and a one-line `##` summary.
2. **Extend, don't branch.** New weapon type, super, map piece, controller or game mode means a new subclass. Never add `if hero == "knight"` checks.
3. **Numbers live in data, not code.** Heroes and weapons are `.tres` files in `data/`. Maps are JSON files in `maps/`.
4. **Keep classes apart.** Children report upward with signals. UI reads the game and never changes it.
5. **Readable first.** Typed GDScript, clear full names, short functions. Comments explain why, not what.
6. **Never load player-made content as `.tres` or `.tscn`.** Those can run code. That's why maps are JSON.
7. **Test and commit each step separately.** Don't mix a refactor with a new feature.

## Structure

| Folder | Holds |
|---|---|
| `src/core` | `Game` (switches areas), `Arena` (one running area), shared helpers |
| `src/data` | Resource classes that describe fighters and weapons |
| `src/fighters` | `Fighter` and its parts: health, visuals |
| `src/controllers` | Who drives a fighter: player, bot or monster. They only fill in a `FighterCommand` |
| `src/combat` | Weapons, projectiles, hits and supers |
| `src/world` | Map loader, map pieces, pickups, storm |
| `src/modes` | Rules for each area: hub, free-for-all, raid |
| `src/ui` | HUD |
| `data`, `maps`, `shaders`, `assets`, `tests` | Content and tests |

Everything that fights is a `Fighter`. Everything that can be hit has `take_hit(hit: Hit)`.
Online play will plug in as another controller, so fighters must only ever act on a `FighterCommand`.

## Art direction

Ethereal and high contrast: dark, see-through objects (alpha around 0.2) with a sharp glowing rim.

- Signature colour: bioluminescent cyan `#00F0FF`. Enemies glow in hot colours so they stand out.
- Characters and props use `shaders/ethereal.gdshader`. Walls and rock use `shaders/ethereal_stone.gdshader`.
- Keep scenes dark. The glow is the light.

## Libraries

Jolt, FastNoiseLite, Recast navmeshes and meshoptimizer LODs come with Godot. Terrain3D, Voxel Tools and Effekseer
are in `addons/`. Textures come from Material Maker. Characters and props are KayKit (CC0). Licenses are in `licenses/`.
