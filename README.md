[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ALENSALIM/best-physics-sandbox-game-20261129/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/ALENSALIM/best-physics-sandbox-game-20261129/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

An entry for the [make.fun "Make the best physics sandbox game" bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) \u2014 $100 shared by the top 50.

# Tumbleworks \u2014 Scrapyard Physics Sandbox

A complete original 2D physics sandbox game for the make.fun bounty
`best-physics-sandbox-game-20261129-0300`. It runs in a desktop browser from static
files with no network request, played with keyboard and mouse.

**The game:** build structures and vehicles from scrapyard parts \u2014 beams,
crates, balls, wheels, springs, ropes and pins \u2014 then press Play and watch
gravity, collisions and breakable joints decide whether your bridge holds,
your tower stands, or your cart flies across the gap. A wrecking ball hangs
from the gantry crane, ready to swing into whatever you built.

**Challenges:** Bridge the Gap (span the chasm and send the cart across),
Tower Up (build the tallest tower that still stands), Launch Ramp (fling the
steel ball into the target zone). Free Play mode for unlimited building and
breaking. Moon / Earth / Jupiter gravity, wind gusts, and a parts budget.

**Controls:** click a tool, then click/drag on the canvas to place parts;
Space Play/Pause, R reset, Z undo, Delete remove selected, 1\u20137 select tools,
B wrecking ball, W wind gust, G cycle gravity, M mute, P pause, H help.

**Tech:** a small verlet physics engine written from scratch (points, mass,
gravity, distance constraints, breakable joints, circle collisions \u2014 no
physics library); all art drawn in code on a 2D canvas; all sound
synthesised with WebAudio. Everything is generated or drawn in code \u2014 no
external assets, no network.

**Play it:** `node serve.ts`, then open http://localhost:8080 in desktop
Chrome. Screenshots are real frames of the running game:
`?shot=build`, `?shot=collapse`, `?shot=flight`, `?shot=tower`.

**Hand in:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

MIT licensed. All art, sounds and names are original.
