// Tumbleworks — Scrapyard Physics Sandbox. Shared constants for the yard.
// All dimensions are in canvas pixels; the playfield is 1280 x 720.

export const W = 1280;
export const H = 640;

export const GROUND_Y = 540; // top of the yard floor
export const PIT_Y = 624; // floor of the chasm
export const GAP_LEFT = 560; // left lip of the chasm
export const GAP_RIGHT = 880; // right lip of the chasm
export const GAP_WIDTH = GAP_RIGHT - GAP_LEFT; // 320 px

export const GRAVITY = {
  moon: { name: 'Moon', g: 0.16, label: 'Moon 0.16g' },
  earth: { name: 'Earth', g: 0.5, label: 'Earth 1.0g' },
  jupiter: { name: 'Jupiter', g: 1.25, label: 'Jupiter 2.5g' },
};
export const GRAVITY_ORDER = ['moon', 'earth', 'jupiter'];

export const BUDGET = 40; // parts allowed in a challenge build
export const STEP = 1 / 60; // fixed physics step
export const ITERATIONS = 120; // constraint solver passes per step —
// Gauss-Seidel converges slowly along long chains (a 6-bay truss needs
// many sweeps), so a small count lets structures creep and sag.
export const DAMPING = 0.99; // air drag on verlet velocity — strong
// enough to settle a stiff truss's bounce within a couple of seconds,
// light enough that carts and balls keep rolling.
export const BOUNCE = 0.25; // restitution on hard impacts
export const FRICTION = 0.92; // tangential damping on ground contact

export const TARGET = { x: 1060, y: GROUND_Y, w: 120, cx: 1060 }; // launch target zone centre
export const CRANE_X = 1120; // gantry crane anchor for the wrecking ball
export const CRANE_Y = 64;

export const PALETTE = {
  skyTop: '#7fb2d9',
  skyBottom: '#d9e8dd',
  sun: '#ffd66b',
  ground: '#6b5a44',
  groundTop: '#8a7a5c',
  pit: '#3d3129',
  wood: '#b07a3e',
  woodDark: '#7d5527',
  steel: '#7e8b96',
  steelDark: '#55606a',
  crate: '#c98f3d',
  rubber: '#2e2e33',
  rope: '#d8c49a',
  spring: '#c94f4f',
  ball: '#c8ccd2',
  accent: '#e2574c',
  hudBg: 'rgba(24, 28, 34, 0.88)',
  hudText: '#f2ead8',
};

export const TOOL_DEFS = [
  { id: 'beam', key: '1', name: 'Beam', hint: 'Drag to set length + angle' },
  { id: 'crate', key: '2', name: 'Crate', hint: 'Click to drop a crate' },
  { id: 'ball', key: '3', name: 'Ball', hint: 'Click to drop a steel ball' },
  { id: 'wheel', key: '4', name: 'Wheel', hint: 'Click to drop a wheel' },
  { id: 'spring', key: '5', name: 'Spring', hint: 'Drag between two points' },
  { id: 'rope', key: '6', name: 'Rope', hint: 'Drag to hang a rope' },
  { id: 'pin', key: '7', name: 'Pin', hint: 'Click a part to pin it down' },
  { id: 'wreck', key: 'b', name: 'Wrecking Ball', hint: 'Release the crane ball' },
  { id: 'eraser', key: '8', name: 'Eraser', hint: 'Click a part to remove it' },
];

export const CHALLENGES = {
  bridge: {
    id: 'bridge',
    name: 'Bridge the Gap',
    blurb: 'Span the 320 px chasm, then send the cart across.',
  },
  tower: {
    id: 'tower',
    name: 'Tower Up',
    blurb: 'Build the tallest tower that still stands 5 s after Play.',
  },
  launch: {
    id: 'launch',
    name: 'Launch Ramp',
    blurb: 'Fling the steel ball into the painted target zone.',
  },
  free: {
    id: 'free',
    name: 'Free Play',
    blurb: 'Unlimited parts. Build it, break it, wreck it.',
  },
};
