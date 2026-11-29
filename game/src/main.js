// Tumbleworks — Scrapyard Physics Sandbox. Boot + game loop.
// The game is static files only: no fetch, no network, no library.

import { makeGame, stepGame } from './world.js';
import { drawWorld } from './render.js';
import { bindInput, bindToolbar } from './input.js';
import { makeHud } from './hud.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed') ?? 20261129);
const shotParam = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = makeGame(Number.isFinite(seedParam) ? seedParam : 20261129);
const hud = makeHud(game);
const audio = makeAudio(game);

// Wire sound effects to world events.
game.onSnap = () => audio.snap();
game.onThud = (ev) => audio.thud(ev.speed);
game.onChime = () => audio.chime();
game.onWind = () => audio.wind();
game.onPlace = () => audio.place();

bindInput(canvas, game, hud);
bindToolbar(game, hud);

if (shotParam) {
  stageShot(game, shotParam);
}

let last = performance.now();
let hudTick = 0;

function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!game.frozen) {
    // Fixed-step accumulator: physics always advances in 1/60 s steps.
    frame.acc = (frame.acc ?? 0) + dt;
    let n = 0;
    while (frame.acc >= 1000 / 60 && n < 4) {
      stepGame(game);
      frame.acc -= 1000 / 60;
      n++;
    }
    if (n === 4) frame.acc = 0;
  }
  drawWorld(ctx, game);
  hudTick += 1;
  if (hudTick % 6 === 0) hud.refresh();
  requestAnimationFrame(frame);
}

hud.refresh();
requestAnimationFrame(frame);

// Expose a tiny handle for headless play-testing.
window.__tumbleworks = { game, hud };
