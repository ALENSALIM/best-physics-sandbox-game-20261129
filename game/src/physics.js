// A small verlet physics engine written from scratch for Tumbleworks.
// Points carry position, previous position (velocity) and mass; distance
// constraints are solved over several iterations per fixed 1/60 s step.
// No physics library is used anywhere in this game.

import {
  BOUNCE, DAMPING, GAP_LEFT, GAP_RIGHT, GROUND_Y, H, ITERATIONS, PIT_Y, W,
} from './config.js';

let nextPointId = 1;
let nextConstraintId = 1;

export function makePoint(x, y, opts = {}) {
  return {
    id: nextPointId++,
    x, y, px: x, py: y,
    mass: opts.mass ?? 1,
    invMass: opts.pinned ? 0 : 1 / (opts.mass ?? 1),
    pinned: !!opts.pinned,
    radius: opts.radius ?? 0,
    // tag lets collision code treat wheels differently (they roll).
    tag: opts.tag ?? 'point',
    // friction multiplier for this point (wheels grip, balls slide).
    grip: opts.grip ?? 1,
  };
}

export function makeConstraint(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    id: nextConstraintId++,
    a, b,
    rest: opts.rest ?? Math.hypot(dx, dy),
    stiff: opts.stiff ?? 1, // 1 = rigid, lower = springy
    // strain past which the joint snaps (null = unbreakable)
    breakStrain: opts.breakStrain ?? null,
    broken: false,
    kind: opts.kind ?? 'rod',
    // visual width of the link when drawn
    width: opts.width ?? 6,
  };
}

export function makeWorld(gravity) {
  return {
    points: [],
    constraints: [],
    gravity,
    time: 0,
    stepCount: 0,
    // events raised during a step, consumed by the game for sound/particles
    events: [],
    wind: 0, // current horizontal wind acceleration
    windTimer: 0,
  };
}

export function addPoint(world, point) {
  world.points.push(point);
  return point;
}

export function addConstraint(world, constraint) {
  world.constraints.push(constraint);
  return constraint;
}

function integrate(world) {
  const g = world.gravity;
  for (const p of world.points) {
    if (p.pinned) { p.px = p.x; p.py = p.y; continue; }
    const vx = (p.x - p.px) * DAMPING;
    const vy = (p.y - p.py) * DAMPING;
    p.px = p.x;
    p.py = p.y;
    p.x += vx + world.wind;
    p.y += vy + g;
  }
}

function solveConstraints(world) {
  for (let iter = 0; iter < ITERATIONS; iter++) {
    for (const c of world.constraints) {
      if (c.broken) continue;
      const { a, b } = c;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      const diff = (dist - c.rest) / dist;
      const wSum = a.invMass + b.invMass;
      if (wSum === 0) continue;
      const k = c.stiff;
      const ox = dx * diff * k;
      const oy = dy * diff * k;
      const wa = a.invMass / wSum;
      const wb = b.invMass / wSum;
      a.x += ox * wa;
      a.y += oy * wa;
      b.x -= ox * wb;
      b.y -= oy * wb;
    }
  }
}

function collidePointWithSegment(p, x1, y1, x2, y2, radius) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 0.0001;
  let t = ((p.x - x1) * dx + (p.y - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + dx * t;
  const cy = y1 + dy * t;
  const ox = p.x - cx;
  const oy = p.y - cy;
  const dist = Math.hypot(ox, oy);
  const minDist = p.radius + radius;
  if (dist >= minDist || dist === 0) return false;
  const nx = ox / dist;
  const ny = oy / dist;
  const push = minDist - dist;
  p.x += nx * push;
  p.y += ny * push;
  // Reflect the velocity: the normal part bounces, the tangential part
  // loses a little to friction (wheels grip harder than balls).
  const vx = p.x - p.px;
  const vy = p.y - p.py;
  const vn = vx * nx + vy * ny;
  if (vn < 0) {
    const tx = vx - vn * nx;
    const ty = vy - vn * ny;
    // Rolling friction is small: a ball or wheel keeps most of its
    // tangential speed, so carts roll and launched balls fly. (Wheels
    // grip harder than balls, so they slow a touch faster.)
    const tang = Math.max(0.85, 1 - 0.02 * p.grip);
    const nvx = tx * tang + nx * (-vn) * BOUNCE;
    const nvy = ty * tang + ny * (-vn) * BOUNCE;
    p.px = p.x - nvx;
    p.py = p.y - nvy;
    return true;
  }
  return false;
}

// A floor is one-sided: a point at or just below its surface is pushed
// back UP onto it. The generic segment collision pushes a point away
// from the line on whichever side it sits, so a point that slips a
// hair below a floor gets shoved further down instead of back up —
// that is how a crate sank straight through the ground.
function collideFloor(p, x1, y, x2) {
  if (p.x < x1 - p.radius || p.x > x2 + p.radius) return false;
  const overlap = p.y + p.radius - y;
  if (overlap <= 0 || overlap > p.radius + 2) return false;
  const vx = p.x - p.px;
  const vy = p.y - p.py;
  const tang = Math.max(0.85, 1 - 0.02 * p.grip);
  p.y = y - p.radius;
  p.px = p.x - vx * tang;
  // Falling in: bounce a little. Rising out: keep the upward speed.
  p.py = vy > 0 ? p.y + vy * BOUNCE : p.y - vy;
  return true;
}

function collideWorld(world) {
  const pts = world.points;
  // Points joined by a constraint (welds, beams, ropes) must not push
  // each other apart: their rest distances are often far smaller than
  // their radii, and collision would tear every jointed structure apart.
  const linked = new Set();
  for (const c of world.constraints) {
    if (c.broken) continue;
    const lo = Math.min(c.a.id, c.b.id);
    const hi = Math.max(c.a.id, c.b.id);
    linked.add(`${lo}:${hi}`);
  }
  const areLinked = (a, b) => {
    const lo = Math.min(a.id, b.id);
    const hi = Math.max(a.id, b.id);
    return linked.has(`${lo}:${hi}`);
  };
  // Static yard: two ground slabs, the chasm walls and the pit floor.
  const statics = [
    // [x1, y1, x2, y2, radius]
    [0, GROUND_Y, GAP_LEFT, GROUND_Y, 0],
    [GAP_RIGHT, GROUND_Y, W, GROUND_Y, 0],
    [GAP_LEFT, GROUND_Y, GAP_LEFT, PIT_Y, 0],
    [GAP_RIGHT, GROUND_Y, GAP_RIGHT, PIT_Y, 0],
    [GAP_LEFT, PIT_Y, GAP_RIGHT, PIT_Y, 0],
  ];
  for (const p of pts) {
    if (p.pinned || p.radius <= 0) continue;
    // Canvas side walls.
    if (p.x < p.radius) { p.x = p.radius; p.px = p.x + (p.x - p.px) * BOUNCE; }
    if (p.x > W - p.radius) { p.x = W - p.radius; p.px = p.x + (p.x - p.px) * BOUNCE; }
    if (p.y < p.radius) { p.y = p.radius; p.py = p.y + (p.y - p.py) * BOUNCE; }
    for (const [x1, y1, x2, y2, r] of statics) {
      const hit = y1 === y2
        ? collideFloor(p, x1, y1, x2)
        : collidePointWithSegment(p, x1, y1, x2, y2, r);
      if (hit) {
        const speed = Math.hypot(p.x - p.px, p.y - p.py);
        if (speed > 5) {
          world.events.push({ type: 'thud', x: p.x, y: p.y, speed });
        }
      }
    }
    // Resting contact: squash the tiny jitter a verlet point keeps on the floor.
    // Both banks count: the old test only covered the left bank, so a
    // crate set down on the right bank sank straight through the ground
    // — its corners' downward velocity never got zeroed and the solver
    // dragged them down faster than the collision could push them up.
    const onBank = p.x < GAP_LEFT - p.radius || p.x > GAP_RIGHT + p.radius;
    if (Math.abs(p.y + p.radius - GROUND_Y) < 1.5 && onBank) {
      p.py = p.y;
    }
  }
  // Circle vs circle between free points (never between linked points).
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    if (a.radius <= 0) continue;
    for (let j = i + 1; j < pts.length; j++) {
      const b = pts[j];
      if (b.radius <= 0) continue;
      if (areLinked(a, b)) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = a.radius + b.radius;
      if (dist >= min || dist === 0) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const push = (min - dist) / 2;
      const wSum = a.invMass + b.invMass;
      if (wSum === 0) continue;
      const wa = a.invMass / wSum;
      const wb = b.invMass / wSum;
      a.x -= nx * push * wa * 2;
      a.y -= ny * push * wa * 2;
      b.x += nx * push * wb * 2;
      b.y += ny * push * wb * 2;
    }
  }
  // Points against beam/crate segments (capsule collision, radius 4).
  // A point linked to either end of the segment is part of that joint,
  // so it is skipped: the constraint already holds it in place.
  for (const c of world.constraints) {
    if (c.broken || c.kind === 'rope') continue;
    for (const p of pts) {
      if (p.radius <= 0 || p.pinned) continue;
      if (p === c.a || p === c.b) continue;
      if (areLinked(p, c.a) || areLinked(p, c.b)) continue;
      collidePointWithSegment(p, c.a.x, c.a.y, c.b.x, c.b.y, 4);
    }
  }
}

function checkBreaks(world) {
  for (const c of world.constraints) {
    if (c.broken || c.breakStrain == null) continue;
    const dx = c.b.x - c.a.x;
    const dy = c.b.y - c.a.y;
    const dist = Math.hypot(dx, dy);
    // Strain relative to the rest length — but a weld between two
    // coincident points has rest 0, and a 0/0 or x/0 strain is meaningless,
    // so measure tiny rests against an 8 px floor instead. (Before this
    // fix, every coincident weld snapped on the first step it was nudged.)
    const strain = Math.abs(dist - c.rest) / Math.max(c.rest, 8);
    if (strain > c.breakStrain) {
      c.broken = true;
      world.events.push({
        type: 'snap', x: (c.a.x + c.b.x) / 2, y: (c.a.y + c.b.y) / 2,
      });
    }
  }
}

export function stepWorld(world) {
  world.events.length = 0;
  if (world.windTimer > 0) {
    world.windTimer -= 1;
  } else {
    world.wind = 0;
  }
  integrate(world);
  solveConstraints(world);
  collideWorld(world);
  solveConstraints(world);
  // A second collision pass so the ground has the last word: the
  // solver above re-asserts every rod's rest length, which drags a
  // resting body's contact points back down through the floor it
  // just got pushed out of (a crate sank 47 px this way).
  collideWorld(world);
  checkBreaks(world);
  world.stepCount += 1;
  world.time += 1 / 60;
}

export function resetPointIds() {
  nextPointId = 1;
  nextConstraintId = 1;
}
