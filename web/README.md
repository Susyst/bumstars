# Bumstars

A third-person 3D brawler in the browser. Make your own character, walk up the stairs of Nexus City, and pick a fight.

- **Your character**: name, face, hair, body, outfit and colours. No classes: every character can use every weapon.
- **Weapons**: 5 blades and hammers, 3 bows. Each has its own super.
- **Progress**: 20 levels, a skill tree with three branches, and weapons, armor, boots and accessories in four rarities to find, upgrade or scrap.
- **PvP**: Skyline Arena, Mirror Lake, Magma Crown and Cargo Docks. Last one standing wins, and each match has a random twist.
- **Raids**: Sector 7 and Frost Station. Survive the waves with two teammates, then beat the Titan.
- **Power cubes**: break crates for cubes of power, health, speed and more. Knocked-out rivals drop theirs.

WASD moves, the mouse aims, click attacks, right click or Q is the super, Shift dodges, Space jumps, E uses things, Tab opens your gear.

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev            # server on 2567, game on http://localhost:5173
npm run build && npm start   # everything on http://localhost:2567, as on a real server
npm run build:offline  # client/dist-offline/index.html, the whole game in one file
```

`CLAUDE.md` explains how the code is put together.

## Host it

One Node process on one port (`PORT`, 2567 by default) serves the game, the API and the match rooms.
Set `DATABASE_URL` to a PostgreSQL server. Without it, characters are kept in `server/.data` by PGlite.
Players who enter the same gate within ten seconds of each other land in the same match. Bots fill the empty places.
