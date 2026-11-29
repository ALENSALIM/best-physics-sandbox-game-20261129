// Deterministic staged scenes for the four screenshots. Each shot builds
// a fixed scene from a fixed seed, steps the physics a fixed number of
// steps, then freezes — so the same URL renders the same pixels on every
// load. Shots are taken from the running game, never composed or edited.
// Structures are built from shared joint points, the same way the demo
// builds are, so a staged bridge or tower stands as one rigid frame.

import { GROUND_Y, GAP_LEFT } from './config.js';
import { addPart, clearBuild, loadDemo, sendCart, setChallenge } from './world.js';
import { makeBall, makeBeamBetween, makeCrate, makePin, makeWheel } from './parts.js';
import { addPoint, makePoint, stepWorld } from './physics.js';
import { burst } from './world.js';

function settle(game, steps) {
  for (let i = 0; i < steps; i++) stepWorld(game.world);
}

function pinAt(game, part, x, y) {
  const pin = makePin(game.world, part, x, y);
  if (pin) addPart(game, pin);
}

function joint(game, x, y) {
  return addPoint(game.world, makePoint(x, y, { mass: 1.2, radius: 5, tag: 'beam' }));
}

function halfBridge(game) {
  const { world } = game;
  const deckY = GROUND_Y - 6;
  // A half-built bridge: three deck segments on shared joints, pinned at
  // both ends, truss posts + top chord above, one beam still angled down
  // mid-placement over the gap.
  const J = [];
  for (let i = 0; i <= 3; i++) {
    J.push(joint(game, GAP_LEFT - 20 + i * 62, deckY));
  }
  const C = [null];
  for (let i = 1; i < 3; i++) {
    C.push(joint(game, GAP_LEFT - 20 + i * 62, deckY - 36));
  }
  const deck = [];
  for (let i = 0; i < 3; i++) deck.push(addPart(game, makeBeamBetween(world, J[i], J[i + 1])));
  const posts = [];
  for (let i = 1; i < 3; i++) {
    posts.push(addPart(game, makeBeamBetween(world, J[i], C[i])));
    addPart(game, makeBeamBetween(world, C[i], J[i + 1]));
  }
  addPart(game, makeBeamBetween(world, C[1], C[2]));
  pinAt(game, deck[0], J[0].x, J[0].y);
  pinAt(game, deck[2], J[3].x, J[3].y);
  // The loose beam: jointed at the deck end, angled down over the gap.
  const looseEnd = joint(game, GAP_LEFT + 230, deckY + 46);
  addPart(game, makeBeamBetween(world, J[3], looseEnd));
  addPart(game, makeCrate(world, 330, GROUND_Y - 26));
  addPart(game, makeWheel(world, 450, GROUND_Y - 20));
  // The steel ball waits on a small pinned ramp at the left: two ramp
  // segments jointed at the support leg, with a flat parking platform
  // at the top so the ball stays put.
  const A = joint(game, 120, GROUND_Y);
  const B = joint(game, 190, GROUND_Y - 45);
  const Cc = joint(game, 240, GROUND_Y - 48);
  const legB = joint(game, 190, GROUND_Y);
  const rampAB = addPart(game, makeBeamBetween(world, A, B));
  const rampBC = addPart(game, makeBeamBetween(world, B, Cc));
  const rampLeg = addPart(game, makeBeamBetween(world, B, legB));
  // Pin the ramp's foot, the leg's foot and the platform end: a pin
  // joint alone would let the ramp swing down like a pendulum.
  pinAt(game, rampAB, A.x, A.y);
  pinAt(game, rampLeg, legB.x, legB.y);
  pinAt(game, rampBC, Cc.x, Cc.y);
  addPart(game, makeBall(world, 215, GROUND_Y - 66));
}

function tallTower(game, cx = 330) {
  const { world } = game;
  // Six storeys from shared corner points, a diagonal across each
  // storey, crate + ball on top.
  const widths = [52, 42, 33, 25, 18, 12];
  let y = GROUND_Y;
  let prevTop = null;
  for (let level = 0; level < 6; level++) {
    const wb = widths[level];
    const wt = level < 5 ? widths[level + 1] : 8;
    // The bottom corners of level 0 are fresh joints; higher levels reuse
    // the previous level's top corners, so the tower is one frame.
    const bl = prevTop ? prevTop[0] : joint(game, cx - wb, y);
    const br = prevTop ? prevTop[1] : joint(game, cx + wb, y);
    const tl = joint(game, cx - wt, y - 52);
    const tr = joint(game, cx + wt, y - 52);
    const bottomBeam = addPart(game, makeBeamBetween(world, bl, br));
    addPart(game, makeBeamBetween(world, bl, tl));
    addPart(game, makeBeamBetween(world, br, tr));
    addPart(game, makeBeamBetween(world, tl, tr));
    addPart(game, makeBeamBetween(world, bl, tr));
    // Pin the base corners: a tall narrow tower on free feet topples
    // on its own sway, pinned feet keep it standing until it is hit.
    if (level === 0) {
      pinAt(game, bottomBeam, bl.x, bl.y);
      pinAt(game, bottomBeam, br.x, br.y);
    }
    prevTop = [tl, tr];
    y -= 52;
  }
  addPart(game, makeCrate(world, cx, y - 26));
  addPart(game, makeBall(world, cx, y - 78, 14));
}

export function stageShot(game, shot) {
  game.shot = shot;
  game.showStart = false;
  game.showHelp = false;
  clearBuild(game);
  const { world } = game;

  if (shot === 'build') {
    setChallenge(game, 'bridge');
    halfBridge(game);
    game.message = 'Bridge the Gap — deck half built, pin the beams!';
    game.messageTimer = 99;
    game.tool = 'beam';
    settle(game, 40);
  } else if (shot === 'collapse') {
    setChallenge(game, 'tower');
    tallTower(game);
    // Snap the whole first storey above the pinned base: its joints
    // have already failed, so the upper tower topples while the base
    // stands. The top section gets a sideways shove to start the fall.
    const beams = game.parts.filter((p) => p.kind === 'beam');
    for (const b of beams.slice(5, 10)) {
      for (const c of b.constraints) c.broken = true;
    }
    for (const p of game.world.points) {
      if (p.y < 430 && !p.pinned) p.px -= 3;
    }
    const wreck = game.wreck;
    wreck.ball.x = 950;
    wreck.ball.y = 250;
    wreck.ball.px = 964;
    wreck.ball.py = 250;
    game.wreckReleased = true;
    game.playing = true;
    game.mode = 'play';
    settle(game, 22);
    game.message = 'Tower down! Joints snapping everywhere.';
    game.messageTimer = 99;
    burst(game, 330, GROUND_Y - 160, 'dust', 14);
    burst(game, 420, GROUND_Y - 90, 'dust', 10);
  } else if (shot === 'flight') {
    setChallenge(game, 'bridge');
    // A full bridge with a ramp at the left lip; the cart launches off it.
    loadDemo(game);
    const D = joint(game, GAP_LEFT - 150, GROUND_Y);
    const E = joint(game, GAP_LEFT - 80, GROUND_Y - 35);
    const F = joint(game, GAP_LEFT - 10, GROUND_Y - 70);
    const legE = joint(game, GAP_LEFT - 80, GROUND_Y);
    const rampDE = addPart(game, makeBeamBetween(world, D, E));
    const rampEF = addPart(game, makeBeamBetween(world, E, F));
    const rampLeg = addPart(game, makeBeamBetween(world, E, legE));
    pinAt(game, rampDE, D.x, D.y);
    pinAt(game, rampLeg, legE.x, legE.y);
    pinAt(game, rampEF, F.x, F.y);
    game.playing = true;
    game.mode = 'play';
    sendCart(game);
    // Stage the cart mid-flight over the gap: it has just left the
    // kicker with a rightward velocity, so it hangs in the air above
    // the chasm while the physics steps it forward a few frames.
    // (Rolling it up the kicker instead left it grinding on the ramp
    // at capture time, never airborne.)
    if (game.cart) {
      for (const p of game.cart.points) {
        p.x += 380;
        p.y -= 70;
        p.px = p.x - 6;
        p.py = p.y;
      }
    }
    settle(game, 12);
    game.message = 'Cart airborne over the gap!';
    game.messageTimer = 99;
  } else if (shot === 'tower') {
    setChallenge(game, 'free');
    tallTower(game, 950);
    // The wrecking ball hangs from the crane beside the finished tower.
    addPart(game, makeCrate(world, 480, GROUND_Y - 26));
    addPart(game, makeWheel(world, 400, GROUND_Y - 20));
    game.score = 780;
    game.message = 'Free Play — tower standing at 7.8 m.';
    game.messageTimer = 99;
    game.tool = 'beam';
    settle(game, 90);
  }
  game.frozen = true;
  game.playing = false;
  game.mode = 'build';
}
