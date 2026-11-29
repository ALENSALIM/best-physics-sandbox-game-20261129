// Part factories. Every part is a small bundle of verlet points and
// constraints built from the brief: beams, crates, balls, wheels, springs,
// ropes, pins and the crane's wrecking ball. Nothing here is copied from
// any other game or library.

import { GROUND_Y, PALETTE } from './config.js';
import { addConstraint, addPoint, makeConstraint, makePoint } from './physics.js';

let nextPartId = 1;

export function resetPartIds() {
  nextPartId = 1;
}

function basePart(world, kind, points, constraints, extra = {}) {
  const part = {
    id: nextPartId++,
    kind,
    points,
    constraints,
    broken: false,
    ...extra,
  };
  return part;
}

// A crate: four corners, edge + diagonal constraints, slightly breakable.
export function makeCrate(world, cx, cy, size = 52) {
  const h = size / 2;
  const corners = [
    makePoint(cx - h, cy - h, { mass: 1.5, radius: 6, tag: 'crate' }),
    makePoint(cx + h, cy - h, { mass: 1.5, radius: 6, tag: 'crate' }),
    makePoint(cx + h, cy + h, { mass: 1.5, radius: 6, tag: 'crate' }),
    makePoint(cx - h, cy + h, { mass: 1.5, radius: 6, tag: 'crate' }),
  ];
  corners.forEach((p) => addPoint(world, p));
  const [a, b, c, d] = corners;
  const cons = [
    makeConstraint(a, b, { stiff: 1, breakStrain: 0.3, kind: 'rod', width: 6 }),
    makeConstraint(b, c, { stiff: 1, breakStrain: 0.3, kind: 'rod', width: 6 }),
    makeConstraint(c, d, { stiff: 1, breakStrain: 0.3, kind: 'rod', width: 6 }),
    makeConstraint(d, a, { stiff: 1, breakStrain: 0.3, kind: 'rod', width: 6 }),
    makeConstraint(a, c, { stiff: 0.9, breakStrain: 0.35, kind: 'rod', width: 3 }),
    makeConstraint(b, d, { stiff: 0.9, breakStrain: 0.35, kind: 'rod', width: 3 }),
  ];
  cons.forEach((k) => addConstraint(world, k));
  return basePart(world, 'crate', corners, cons, {
    color: PALETTE.crate, size, label: 'Crate',
  });
}

// A steel ball: one heavy point with a radius.
export function makeBall(world, x, y, radius = 18) {
  // A steel ball barely grips: it rolls far on a shallow slope.
  // At grip 0.7 the launch ball lost most of its speed to rolling
  // friction before it ever reached the lip of the ramp.
  const p = addPoint(world, makePoint(x, y, { mass: 2.5, radius, tag: 'ball', grip: 0.15 }));
  return basePart(world, 'ball', [p], [], {
    color: PALETTE.ball, radius, label: 'Steel ball',
  });
}

// A wheel: a ball that grips and rolls.
export function makeWheel(world, x, y, radius = 20) {
  const p = addPoint(world, makePoint(x, y, { mass: 1.6, radius, tag: 'wheel', grip: 1.6 }));
  return basePart(world, 'wheel', [p], [], {
    color: PALETTE.rubber, radius, label: 'Wheel', spin: 0,
  });
}

// A pin fixes the nearest point of a part in space.
export function makePin(world, part, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of part.points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (!best) return null;
  best.pinned = true;
  best.invMass = 0;
  best.px = best.x;
  best.py = best.y;
  return basePart(world, 'pin', [best], [], {
    color: PALETTE.accent, label: 'Pin', pinnedPoint: best,
  });
}

// The wrecking ball: a heavy steel sphere on a chain from the crane.
export function makeWreckingBall(world, anchorX, anchorY) {
  const links = 9;
  const pts = [];
  const anchor = addPoint(world, makePoint(anchorX, anchorY, { pinned: true, radius: 2, tag: 'anchor' }));
  pts.push(anchor);
  let prev = anchor;
  const cons = [];
  for (let i = 1; i <= links; i++) {
    const p = addPoint(world, makePoint(anchorX, anchorY + i * 26, {
      mass: 0.6, radius: 3, tag: 'chain',
    }));
    pts.push(p);
    cons.push(addConstraint(world, makeConstraint(prev, p, {
      stiff: 1, breakStrain: null, kind: 'rope', width: 3,
    })));
    prev = p;
  }
  const ball = addPoint(world, makePoint(anchorX, anchorY + links * 26 + 30, {
    mass: 9, radius: 30, tag: 'wreck', grip: 0.8,
  }));
  pts.push(ball);
  cons.push(addConstraint(world, makeConstraint(prev, ball, {
    stiff: 1, breakStrain: null, kind: 'rod', width: 5,
  })));
  return basePart(world, 'wreck', pts, cons, {
    color: '#3a3f45', radius: 30, label: 'Wrecking ball', anchor, ball,
  });
}

// The little cart for the bridge challenge: two wheels + a bed.
export function makeCart(world, x, y) {
  const w1 = addPoint(world, makePoint(x - 26, y, { mass: 1.4, radius: 14, tag: 'wheel', grip: 1.8 }));
  const w2 = addPoint(world, makePoint(x + 26, y, { mass: 1.4, radius: 14, tag: 'wheel', grip: 1.8 }));
  const bed1 = addPoint(world, makePoint(x - 30, y - 22, { mass: 1.2, radius: 5, tag: 'cart' }));
  const bed2 = addPoint(world, makePoint(x + 30, y - 22, { mass: 1.2, radius: 5, tag: 'cart' }));
  const cons = [
    makeConstraint(w1, bed1, { stiff: 1, breakStrain: 0.5, kind: 'rod', width: 5 }),
    makeConstraint(w2, bed2, { stiff: 1, breakStrain: 0.5, kind: 'rod', width: 5 }),
    makeConstraint(bed1, bed2, { stiff: 1, breakStrain: 0.5, kind: 'rod', width: 5 }),
    makeConstraint(w1, bed2, { stiff: 0.9, breakStrain: 0.5, kind: 'rod', width: 3 }),
    makeConstraint(w2, bed1, { stiff: 0.9, breakStrain: 0.5, kind: 'rod', width: 3 }),
  ];
  cons.forEach((c) => addConstraint(world, c));
  return basePart(world, 'cart', [w1, w2, bed1, bed2], cons, {
    color: '#d97b2b', label: 'Cart', wheels: [w1, w2],
  });
}

// A beam between two EXISTING points (no new points): this is how
// properly joined structures are built — beams that share a joint point
// cannot slide apart, so a truss of shared joints is genuinely rigid,
// where beams merely joined end to end can still fold at the joint.
export function makeBeamBetween(world, a, b) {
  const c = addConstraint(world, makeConstraint(a, b, {
    stiff: 1, breakStrain: 0.22, kind: 'rod', width: 7,
  }));
  return basePart(world, 'beam', [a, b], [c], { color: PALETTE.wood, label: 'Beam' });
}

// A spring between two EXISTING points (no new points).
export function makeSpringBetween(world, a, b) {
  const c = addConstraint(world, makeConstraint(a, b, {
    stiff: 0.25, breakStrain: null, kind: 'spring', width: 4,
  }));
  return basePart(world, 'spring', [a, b], [c], { color: PALETTE.spring, label: 'Spring' });
}

// A rope between two EXISTING points: a chain of small points hanging
// between them.
export function makeRopeBetween(world, a, b) {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const segments = Math.max(3, Math.min(12, Math.round(len / 22)));
  const pts = [a];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    pts.push(addPoint(world, makePoint(
      a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t,
      { mass: 0.4, radius: 3, tag: 'rope' },
    )));
  }
  pts.push(b);
  const cons = [];
  for (let i = 0; i < segments; i++) {
    cons.push(addConstraint(world, makeConstraint(pts[i], pts[i + 1], {
      stiff: 1, breakStrain: null, kind: 'rope', width: 3,
    })));
  }
  return basePart(world, 'rope', pts, cons, { color: PALETTE.rope, label: 'Rope' });
}

// The nearest existing point within `radius` px, for snapping a new
// beam's end onto a joint that is already there.
export function findPointNear(world, x, y, radius = 14) {
  let best = null;
  let bestD = radius;
  for (const p of world.points) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

export function partCenter(part) {
  let sx = 0;
  let sy = 0;
  for (const p of part.points) { sx += p.x; sy += p.y; }
  return { x: sx / part.points.length, y: sy / part.points.length };
}

export function partTop(part) {
  let top = Infinity;
  for (const p of part.points) top = Math.min(top, p.y - (p.radius || 0));
  return top;
}
