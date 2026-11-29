// The yard: game state, parts list, particles, challenge scoring and the
// demo builds. The physics world lives here; rendering and input live in
// their own modules.

import {
  BUDGET, CRANE_X, CRANE_Y, GAP_LEFT, GRAVITY, GROUND_Y, PIT_Y, W,
} from './config.js';
import { makeRng, range } from './rng.js';
import { addPoint, makePoint, makeWorld, stepWorld } from './physics.js';
import {
  makeBall, makeBeamBetween, makeCart, makeCrate, makePin,
  makeWheel, makeWreckingBall, partTop, resetPartIds,
} from './parts.js';
import { scoreChallenges } from './challenges.js';
import { resetPointIds } from './physics.js';

export function makeGame(seed = 20261129) {
  resetPointIds();
  resetPartIds();
  const rng = makeRng(seed);
  const game = {
    seed,
    rng,
    world: makeWorld(GRAVITY.earth.g),
    gravityKey: 'earth',
    parts: [],
    particles: [],
    clouds: [],
    challenge: 'bridge',
    mode: 'build', // 'build' | 'play' | 'paused' | 'over'
    playing: false,
    speed: 1,
    score: 0,
    partsUsed: 0,
    timer: 0,
    message: 'Click a tool, then drag on the yard to build.',
    messageTimer: 0,
    cart: null,
    cartSent: false,
    cartMadeIt: false,
    wreck: null,
    wreckReleased: false,
    towerBest: 0,
    towerSettled: false,
    towerTimer: 0,
    launchBall: null,
    launchResult: null,
    muted: false,
    showHelp: false,
    showStart: true,
    selected: null,
    tool: 'beam',
    shot: null, // 'build' | 'collapse' | 'flight' | 'tower' | null
    frozen: false,
    windGusts: 0,
    challengeDone: false,
    overReason: '',
  };
  for (let i = 0; i < 5; i++) {
    game.clouds.push({
      x: rng() * 1280, y: 40 + rng() * 90, s: 0.6 + rng() * 0.9, v: 0.08 + rng() * 0.12,
    });
  }
  // The crane's wrecking ball is always in the yard, parked at the gantry.
  game.wreck = makeWreckingBall(game.world, CRANE_X, CRANE_Y);
  game.parts.push(game.wreck);
  return game;
}

export function countParts(game) {
  // The wrecking ball and the cart do not count against the budget.
  return game.parts.filter((p) => p.kind !== 'wreck' && p.kind !== 'cart').length;
}

export function addPart(game, part) {
  game.parts.push(part);
  game.partsUsed = countParts(game);
  return part;
}

export function removePart(game, part) {
  const { world } = game;
  game.parts = game.parts.filter((p) => p !== part);
  // Points and constraints survive as long as another part still uses
  // them — joined structures share joint points between beams, so
  // erasing one beam must not delete the joint out from under the rest.
  const keepPoints = new Set();
  const keepCons = new Set();
  for (const p of game.parts) {
    for (const pt of p.points) keepPoints.add(pt.id);
    for (const c of p.constraints) keepCons.add(c.id);
  }
  world.points = world.points.filter((pt) => keepPoints.has(pt.id));
  world.constraints = world.constraints.filter((c) => keepCons.has(c.id));
  if (game.selected === part) game.selected = null;
  if (game.cart === part) game.cart = null;
  // Removing a pin frees the point it held — unless another pin still
  // holds the same point.
  if (part.kind === 'pin' && part.pinnedPoint) {
    const stillPinned = game.parts.some(
      (p) => p.kind === 'pin' && p.pinnedPoint === part.pinnedPoint,
    );
    if (!stillPinned) {
      part.pinnedPoint.pinned = false;
      part.pinnedPoint.invMass = 1 / (part.pinnedPoint.mass || 1);
    }
  }
  game.partsUsed = countParts(game);
}

export function clearBuild(game) {
  for (const part of [...game.parts]) {
    if (part.kind === 'wreck') continue;
    removePart(game, part);
  }
  game.cart = null;
  game.cartSent = false;
  game.cartMadeIt = false;
  game.launchBall = null;
  game.launchResult = null;
  game.score = 0;
  game.towerBest = 0;
  game.towerSettled = false;
  game.challengeDone = false;
  game.message = 'Yard cleared. Build something new.';
  game.messageTimer = 3;
}

export function resetPlay(game) {
  // Restore every point to where the build put it: we snapshot on Play.
  if (!game.snapshot) return;
  const { world } = game;
  world.points = [];
  world.constraints = [];
  for (const snap of game.snapshot.points) {
    const p = { ...snap, px: snap.x, py: snap.y };
    world.points.push(p);
  }
  // Re-link constraints to the restored points by id.
  const byId = new Map(world.points.map((p) => [p.id, p]));
  world.constraints = game.snapshot.constraints.map((s) => ({
    ...s,
    a: byId.get(s.aId),
    b: byId.get(s.bId),
    broken: false,
  }));
  // Re-link parts.
  for (const partSnap of game.snapshot.parts) {
    const part = game.parts.find((p) => p.id === partSnap.id);
    if (!part) continue;
    part.points = partSnap.pointIds.map((id) => byId.get(id));
    part.constraints = partSnap.constraintIds
      .map((id) => world.constraints.find((c) => c.id === id))
      .filter(Boolean);
  }
  game.cartSent = false;
  game.cartMadeIt = false;
  game.launchResult = null;
  game.towerBest = 0;
  game.towerSettled = false;
  game.towerTimer = 0;
  game.challengeDone = false;
  game.score = 0;
  game.timer = 0;
  game.playing = false;
  game.mode = 'build';
  game.message = 'Back to build mode. Press Play to test again.';
  game.messageTimer = 3;
}

export function snapshotBuild(game) {
  const { world } = game;
  game.snapshot = {
    points: world.points.map((p) => ({ ...p })),
    constraints: world.constraints.map((c) => ({
      ...c, aId: c.a.id, bId: c.b.id, a: undefined, b: undefined,
    })),
    parts: game.parts.map((part) => ({
      id: part.id,
      pointIds: part.points.map((p) => p.id),
      constraintIds: part.constraints.map((c) => c.id),
    })),
  };
}

export function setPlaying(game, playing) {
  if (playing && !game.playing) {
    snapshotBuild(game);
    game.mode = 'play';
    game.timer = 0;
    game.message = 'Physics running — watch it hold… or fall!';
    game.messageTimer = 2.5;
  } else if (!playing && game.playing) {
    game.mode = 'build';
    game.message = 'Paused in build mode. Drag parts to adjust.';
    game.messageTimer = 2.5;
  }
  game.playing = playing;
}

export function setGravity(game, key) {
  game.gravityKey = key;
  game.world.gravity = GRAVITY[key].g;
  game.message = `Gravity: ${GRAVITY[key].label}`;
  game.messageTimer = 2;
}

export function gustWind(game, dir) {
  game.world.wind = dir * 0.9;
  game.world.windTimer = 70;
  game.windGusts += 1;
  game.message = dir < 0 ? 'Wind gusts left!' : 'Wind gusts right!';
  game.messageTimer = 1.5;
}

export function releaseWreck(game) {
  if (!game.wreck || game.wreckReleased) return;
  const { ball } = game.wreck;
  // Give the ball a swing: pull it back and let go.
  ball.x -= 130;
  ball.y += 30;
  ball.px = ball.x + 14;
  ball.py = ball.y - 4;
  game.wreckReleased = true;
  game.message = 'Wrecking ball away!';
  game.messageTimer = 2;
}

export function sendCart(game) {
  if (game.challenge !== 'bridge') return;
  if (!game.cart) {
    game.cart = makeCart(game.world, 300, GROUND_Y - 14);
    game.parts.push(game.cart);
  }
  if (!game.playing) setPlaying(game, true);
  game.cartSent = true;
  // A gentle push so the cart rolls on its own.
  for (const w of game.cart.wheels) {
    w.px = w.x - 3;
  }
  game.message = 'Cart rolling!';
  game.messageTimer = 2;
}

export function spawnLaunchBall(game) {
  if (game.launchBall) return game.launchBall;
  const ball = makeBall(game.world, 300, GROUND_Y - 120);
  game.parts.push(ball);
  game.launchBall = ball;
  return ball;
}

export function spawnParticle(game, x, y, kind) {
  game.particles.push({
    x, y,
    vx: range(game.rng, -2.4, 2.4),
    vy: range(game.rng, -3.2, -0.4),
    life: 1,
    kind: kind ?? 'dust',
    size: range(game.rng, 3, 8),
  });
}

export function burst(game, x, y, kind, n = 10) {
  for (let i = 0; i < n; i++) spawnParticle(game, x, y, kind);
}

function updateParticles(game) {
  for (const p of game.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.life -= 0.03;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

function towerHeightM(game) {
  let top = GROUND_Y;
  for (const part of game.parts) {
    if (part.kind === 'wreck' || part.kind === 'cart') continue;
    top = Math.min(top, partTop(part));
  }
  const px = Math.max(0, GROUND_Y - top);
  return px / 40; // 40 px = 1 m on the ruler
}

export function stepGame(game) {
  if (!game.playing || game.frozen) return;
  const steps = game.speed === 2 ? 2 : 1;
  for (let i = 0; i < steps; i++) {
    // The cart has a little motor: while it is rolling, its wheels get a
    // gentle push so it can climb the bridge instead of stalling.
    if (game.cartSent && game.cart) {
      for (const w of game.cart.wheels) {
        if (w.x - w.px < 4) w.px -= 0.18;
      }
    }
    stepWorld(game.world);
    for (const ev of game.world.events) {
      if (ev.type === 'snap') {
        burst(game, ev.x, ev.y, 'dust', 8);
        game.onSnap?.(ev);
      } else if (ev.type === 'thud' && ev.speed > 8) {
        burst(game, ev.x, ev.y, 'dust', 4);
        game.onThud?.(ev);
      }
    }
  }
  game.timer += (1 / 60) * steps;
  if (game.messageTimer > 0) game.messageTimer -= 1 / 60;
  updateParticles(game);
  for (const c of game.clouds) {
    c.x += c.v;
    if (c.x > 1360) c.x = -160;
  }
  scoreChallenges(game);
}

export function setChallenge(game, id) {
  game.challenge = id;
  game.score = 0;
  game.timer = 0;
  game.cartSent = false;
  game.cartMadeIt = false;
  game.launchResult = null;
  game.towerBest = 0;
  game.towerSettled = false;
  game.towerTimer = 0;
  game.challengeDone = false;
  if (id === 'launch') spawnLaunchBall(game);
  game.message = `Challenge: ${id === 'free' ? 'Free Play' : id}. ${id === 'bridge' ? 'Build a bridge, then send the cart.' : id === 'tower' ? 'Build up, then press Play.' : id === 'launch' ? 'Build a ramp for the steel ball.' : 'No limits. Just build and break.'}`;
  game.messageTimer = 4;
}

// ---- demo builds ---------------------------------------------------------

export function loadDemo(game) {
  clearBuild(game);
  const { world } = game;
  if (game.challenge === 'bridge' || game.challenge === 'free') {
    // A beam bridge across the chasm, built from shared joint points:
    // deck joints J[0..6] and truss tops C[1..5]. Every beam references
    // the joint points directly, so the truss is one rigid frame.
    // The deck sits flush with the ground: a deck 6 px above the banks
    // wedged the cart's wheel against the first joint and stalled it.
    const deckY = GROUND_Y;
    const J = [];
    for (let i = 0; i <= 6; i++) {
      J.push(addPoint(world, makePoint(GAP_LEFT - 20 + i * 60, deckY, { mass: 1.2, radius: 5, tag: 'beam' })));
    }
    // The truss hangs BELOW the deck: a truss above the deck put
    // vertical posts right in the cart's lane, and the front wheel
    // bounced off the first post at x=600 and stalled the cart.
    const C = [null];
    for (let i = 1; i < 6; i++) {
      C.push(addPoint(world, makePoint(GAP_LEFT - 20 + i * 60, deckY + 36, { mass: 1.2, radius: 5, tag: 'beam' })));
    }
    for (let i = 0; i < 6; i++) addPart(game, makeBeamBetween(world, J[i], J[i + 1]));
    for (let i = 1; i < 6; i++) {
      addPart(game, makeBeamBetween(world, J[i], C[i]));
      addPart(game, makeBeamBetween(world, C[i], J[i + 1]));
    }
    for (let i = 1; i < 5; i++) addPart(game, makeBeamBetween(world, C[i], C[i + 1]));
    // Pin both ends of the deck to the chasm lips.
    const deck0 = game.parts.find((p) => p.kind === 'beam');
    const pinL = makePin(world, deck0, J[0].x, J[0].y);
    if (pinL) addPart(game, pinL);
    const deckN = game.parts.filter((p) => p.kind === 'beam').pop();
    const pinR = makePin(world, deckN, J[6].x, J[6].y);
    if (pinR) addPart(game, pinR);
    // Props sit on the far side, clear of the cart's lane: the crate
    // used to sit at x=300, right where the cart spawns, and jammed it.
    addPart(game, makeCrate(world, 1150, GROUND_Y - 26));
    addPart(game, makeWheel(world, 1220, GROUND_Y - 20));
    addPart(game, makeBall(world, 1180, GROUND_Y - 18));
  }
  if (game.challenge === 'tower') {
    // Five storeys from shared corner points: each storey's top corners
    // are the next storey's bottom corners, so the tower is one frame.
    // A diagonal across each storey keeps it from shearing.
    const widths = [46, 36, 28, 21, 15];
    let y = GROUND_Y;
    let prevTop = null;
    for (let level = 0; level < 5; level++) {
      const wb = widths[level];
      const wt = level < 4 ? widths[level + 1] : 10;
      const bl = addPoint(world, makePoint(300 - wb, y, { mass: 1.2, radius: 5, tag: 'beam' }));
      const br = addPoint(world, makePoint(300 + wb, y, { mass: 1.2, radius: 5, tag: 'beam' }));
      const tl = prevTop ? prevTop[0] : addPoint(world, makePoint(300 - wt, y - 52, { mass: 1.2, radius: 5, tag: 'beam' }));
      const tr = prevTop ? prevTop[1] : addPoint(world, makePoint(300 + wt, y - 52, { mass: 1.2, radius: 5, tag: 'beam' }));
      const bottomBeam = addPart(game, makeBeamBetween(world, bl, br));
      addPart(game, makeBeamBetween(world, bl, tl));
      addPart(game, makeBeamBetween(world, br, tr));
      addPart(game, makeBeamBetween(world, tl, tr));
      addPart(game, makeBeamBetween(world, bl, tr));
      // Pin the base corners: a tall narrow tower on free feet topples
      // on its own sway, pinned feet keep it standing until it is hit.
      if (level === 0) {
        const pinL = makePin(world, bottomBeam, bl.x, bl.y);
        if (pinL) addPart(game, pinL);
        const pinR = makePin(world, bottomBeam, br.x, br.y);
        if (pinR) addPart(game, pinR);
      }
      prevTop = [tl, tr];
      y -= 52;
    }
    addPart(game, makeCrate(world, 300, y - 26));
  }
  if (game.challenge === 'launch') {
    // A ski-jump ramp: the deck descends the whole way so the ball
    // gains speed, then kicks up at the lip and flies at the target.
    // The old profile dipped and rose again, so the ball stalled in the
    // valley and never reached the target at all.
    const R0 = addPoint(world, makePoint(120, 350, { mass: 1.2, radius: 5, tag: 'beam' }));
    const R1 = addPoint(world, makePoint(300, 430, { mass: 1.2, radius: 5, tag: 'beam' }));
    const R2 = addPoint(world, makePoint(560, 485, { mass: 1.2, radius: 5, tag: 'beam' }));
    const R3 = addPoint(world, makePoint(780, 500, { mass: 1.2, radius: 5, tag: 'beam' }));
    const R4 = addPoint(world, makePoint(900, 485, { mass: 1.2, radius: 5, tag: 'beam' }));
    const L1 = addPoint(world, makePoint(300, GROUND_Y, { mass: 1.2, radius: 5, tag: 'beam' }));
    const L2 = addPoint(world, makePoint(560, PIT_Y, { mass: 1.2, radius: 5, tag: 'beam' }));
    const L3 = addPoint(world, makePoint(780, PIT_Y, { mass: 1.2, radius: 5, tag: 'beam' }));
    const B0 = addPoint(world, makePoint(120, GROUND_Y, { mass: 1.2, radius: 5, tag: 'beam' }));
    addPart(game, makeBeamBetween(world, R0, R1));
    addPart(game, makeBeamBetween(world, R1, R2));
    addPart(game, makeBeamBetween(world, R2, R3));
    addPart(game, makeBeamBetween(world, R3, R4));
    addPart(game, makeBeamBetween(world, R1, L1));
    addPart(game, makeBeamBetween(world, R2, L2));
    addPart(game, makeBeamBetween(world, R3, L3));
    addPart(game, makeBeamBetween(world, B0, R1));
    // Pin the ramp's foot, the brace foot, the three leg feet and the
    // lip end: unpinned feet would let the ramp swing or droop.
    const ramp0 = game.parts.find((p) => p.kind === 'beam' && p.points.includes(R0));
    const pin1 = makePin(world, ramp0, R0.x, R0.y);
    if (pin1) addPart(game, pin1);
    const brace = game.parts.find((p) => p.kind === 'beam' && p.points.includes(B0));
    const pin0 = makePin(world, brace, B0.x, B0.y);
    if (pin0) addPart(game, pin0);
    const legPart1 = game.parts.find((p) => p.kind === 'beam' && p.points.includes(L1));
    const pinL1 = makePin(world, legPart1, L1.x, L1.y);
    if (pinL1) addPart(game, pinL1);
    const legPart2 = game.parts.find((p) => p.kind === 'beam' && p.points.includes(L2));
    const pinL2 = makePin(world, legPart2, L2.x, L2.y);
    if (pinL2) addPart(game, pinL2);
    const legPart3 = game.parts.find((p) => p.kind === 'beam' && p.points.includes(L3));
    const pinL3 = makePin(world, legPart3, L3.x, L3.y);
    if (pinL3) addPart(game, pinL3);
    const lip = game.parts.find((p) => p.kind === 'beam' && p.points.includes(R4));
    const pinLip = makePin(world, lip, R4.x, R4.y);
    if (pinLip) addPart(game, pinLip);
    const ball = spawnLaunchBall(game);
    const bp = ball.points[0];
    // Start on the deck near the top, already rolling, so the ball
    // reaches the lip with enough speed to clear the kick.
    bp.x = 150; bp.y = GROUND_Y - 195; bp.px = 149; bp.py = GROUND_Y - 195;
  }
  game.partsUsed = countParts(game);
  game.message = 'Demo loaded — press Play!';
  game.messageTimer = 3;
}

export { towerHeightM };
