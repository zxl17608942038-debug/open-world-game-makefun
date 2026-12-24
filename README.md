# Aurelia Vale — Make the best open world game

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/zxl17608942038-debug/open-world-game-makefun/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/zxl17608942038-debug/open-world-game-makefun/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

A complete open world in plain HTML5 canvas — no build step, no libraries,
no network. **Aurelia Vale** is one continuous 4800×3600 land you cross on
foot or in a little red buggy: pine forest and snow mountains in the north,
Mirror Lake and a crystal cave in the south, a desert oasis in the east,
and Harbor Town on the west coast, all joined by dirt roads.

Nine named landmarks anchor the map — **Harbor Town, Gullwing Lighthouse,
Pinewood Camp, Snowpeak Shrine, Windmill Farm, Mirror Lake, Castle Ruins,
Sunspire Oasis, Crystal Cave** — and a six-quest story route chains them
together: carry Elder Mara's letter to the lighthouse, gather five sun
crystals, light the shrine, fetch oasis water, and bring it home. A golden
beacon, a dashed route line on the minimap, an edge arrow and a live
distance readout always show the way.

The vale is alive: villagers wander the town (Elder Mara, Finn the Fisher,
Little Pip…), sheep graze at the farm, deer drift through the pines, birds
cross the sky, and a full day-night cycle turns the lighthouse beam and
town lamps on after dark, with rain showers rolling through. Coins and
twelve sun crystals reward exploring off the road.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` statically).

- **WASD / Arrow keys** — walk · **Shift** — sprint (stamina bar)
- **E** — get in / out of the buggy · **W/S** drive, **A/D** steer
- **Tab / N** — full map with every landmark labelled and the route drawn
- **Click** the world or the minimap — set a waypoint
- **P** pause · **M** mute · **Enter** begin / keep exploring
- Touch: drag to move, ACT and MAP buttons on screen

The HUD shows health, stamina, coins and crystals, the current quest with
distance to the objective, a compass with landmark ticks, a minimap with
the route line, and a speedometer while driving. Finish all six quests for
the victory screen, then keep free-roaming.

## What's inside

- `game/world-map.js` — biomes, landmarks, roads, seeded world generation, collision
- `game/player.js` — walking, sprint stamina, pickups
- `game/vehicle.js` — the buggy: throttle, steering, dust, surface speeds
- `game/quests.js` — the six-quest route across the vale
- `game/npcs.js` — villagers, sheep, deer, birds
- `game/render.js` — terrain, town, lighthouse, windmill, castle, day/night light
- `game/hud.js` — quest panel, compass, minimap, full map, title/victory screens
- `game/audio.js` — synthesized WebAudio chimes, fanfare, engine, rain, birdsong
- `game/shots.js` — deterministic `?shot=cover|map|vehicle|quest` poses
- `game/main.js` — game loop, input, camera, clock, weather

All sound is synthesized with WebAudio; every visual is drawn in code.
MIT licensed.
