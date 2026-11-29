// Mouse + keyboard input for Tumbleworks. Toolbar tools place parts;
// in build mode a placed part can be dragged; Delete removes the
// selection. All coordinates are canvas pixels (the canvas is 1280x720
// and is never scaled, so client coords map 1:1 after the offset).

import { BUDGET, GROUND_Y } from './config.js';
import {
  addPart, clearBuild, countParts, gustWind, loadDemo, releaseWreck,
  removePart, resetPlay, sendCart, setChallenge, setGravity, setPlaying,
} from './world.js';
import {
  findPointNear, makeBall, makeBeamBetween, makeCrate, makePin,
  makeRopeBetween, makeSpringBetween, makeWheel, partCenter,
} from './parts.js';
import { addPoint, makePoint } from './physics.js';
import { GRAVITY_ORDER } from './config.js';

// A beam/spring/rope end snaps onto a joint point that is already there
// (within 14 px), so player-built structures join into one rigid frame
// instead of folding at every joint. Otherwise a fresh point is made.
function endPoint(game, x, y) {
  const near = findPointNear(game.world, x, y);
  if (near) return near;
  return addPoint(game.world, makePoint(x, y, { mass: 1.2, radius: 5, tag: 'beam' }));
}

function canvasPos(canvas, ev) {
  const r = canvas.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
}

function partAt(game, x, y) {
  let best = null;
  let bestD = 48;
  for (const part of game.parts) {
    if (part.kind === 'wreck') continue;
    const c = partCenter(part);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) { bestD = d; best = part; }
  }
  return best;
}

function placeAt(game, x, y) {
  const { world, tool } = game;
  const budgetHit = countParts(game) >= BUDGET && game.challenge !== 'free';
  if (budgetHit && tool !== 'eraser' && tool !== 'pin') {
    game.message = `Parts budget reached (${BUDGET}). Erase something first.`;
    game.messageTimer = 3;
    return;
  }
  if (tool === 'crate') addPart(game, makeCrate(world, x, y));
  else if (tool === 'ball') addPart(game, makeBall(world, x, y));
  else if (tool === 'wheel') addPart(game, makeWheel(world, x, y));
  else if (tool === 'pin') {
    const target = partAt(game, x, y);
    if (target) {
      const pin = makePin(world, target, x, y);
      if (pin) addPart(game, pin);
      game.message = 'Pinned! That joint will not move.';
      game.messageTimer = 2;
    }
  } else if (tool === 'eraser') {
    const target = partAt(game, x, y);
    if (target) removePart(game, target);
  }
}

export function bindInput(canvas, game, hud) {
  let drag = null; // {kind:'place-beam'|'place-spring'|'place-rope'|'move', ...}

  canvas.addEventListener('mousedown', (ev) => {
    if (game.showStart) { game.showStart = false; hud.refresh(); return; }
    if (game.frozen) return;
    const { x, y } = canvasPos(canvas, ev);
    const tool = game.tool;
    if (tool === 'beam' || tool === 'spring' || tool === 'rope') {
      drag = { kind: `place-${tool}`, x1: x, y1: y, x2: x, y2: y };
      game.preview = { kind: tool, x1: x, y1: y, x2: x, y2: y };
    } else if (tool === 'wreck') {
      releaseWreck(game);
    } else {
      // Click-to-place tools, or grab a part to drag it in build mode.
      const target = partAt(game, x, y);
      if (target && !game.playing) {
        game.selected = target;
        drag = { kind: 'move', part: target, dx: target.points[0].x - x, dy: target.points[0].y - y, moved: false };
        hud.refresh();
      } else {
        placeAt(game, x, y);
        hud.refresh();
      }
    }
  });

  canvas.addEventListener('mousemove', (ev) => {
    if (!drag) return;
    const { x, y } = canvasPos(canvas, ev);
    if (drag.kind.startsWith('place-')) {
      drag.x2 = x;
      drag.y2 = y;
      game.preview = { kind: drag.kind.slice(6), x1: drag.x1, y1: drag.y1, x2: x, y2: y };
    } else if (drag.kind === 'move') {
      const part = drag.part;
      const cx = partCenter(part);
      const ox = x + drag.dx - part.points[0].x;
      const oy = y + drag.dy - part.points[0].y;
      for (const p of part.points) {
        if (p.pinned) continue;
        p.x += ox;
        p.y += oy;
        p.px = p.x;
        p.py = p.y;
      }
      drag.moved = true;
    }
  });

  canvas.addEventListener('mouseup', (ev) => {
    if (!drag) return;
    const { x, y } = canvasPos(canvas, ev);
    if (drag.kind.startsWith('place-')) {
      const kind = drag.kind.slice(6);
      const len = Math.hypot(x - drag.x1, y - drag.y1);
      if (len > 18) {
        const a = endPoint(game, drag.x1, drag.y1);
        const b = endPoint(game, x, y);
        if (a !== b) {
          if (kind === 'beam') addPart(game, makeBeamBetween(game.world, a, b));
          else if (kind === 'spring') addPart(game, makeSpringBetween(game.world, a, b));
          else if (kind === 'rope') addPart(game, makeRopeBetween(game.world, a, b));
          game.onPlace?.();
        }
      }
      game.preview = null;
    }
    if (drag.kind === 'move' && !drag.moved) {
      game.selected = drag.part;
    }
    drag = null;
    hud.refresh();
  });

  canvas.addEventListener('mouseleave', () => {
    drag = null;
    game.preview = null;
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT')) return;
    const k = ev.key.toLowerCase();
    if (k === ' ') { ev.preventDefault(); setPlaying(game, !game.playing); hud.refresh(); }
    else if (k === 'r') {
      // Reset restores the build as it was when Play was pressed;
      // with nothing played yet, reload the yard fresh.
      if (game.snapshot) { resetPlay(game); hud.refresh(); }
      else location.reload();
    }
    else if (k === 'z') { undoLast(game); hud.refresh(); }
    else if (k === 'delete' || k === 'backspace') {
      if (game.selected) { removePart(game, game.selected); hud.refresh(); }
    }
    else if (k === 'b') { game.tool = 'wreck'; hud.refresh(); releaseWreck(game); }
    else if (k === 'w') { gustWind(game, game.rng() < 0.5 ? -1 : 1); game.onWind?.(); hud.refresh(); }
    else if (k === 'g') {
      const i = GRAVITY_ORDER.indexOf(game.gravityKey);
      setGravity(game, GRAVITY_ORDER[(i + 1) % GRAVITY_ORDER.length]);
      hud.refresh();
    }
    else if (k === 'm') { game.muted = !game.muted; hud.refresh(); }
    else if (k === 'p' || k === 'escape') { setPlaying(game, false); hud.refresh(); }
    else if (k === 'h') { game.showHelp = !game.showHelp; hud.refresh(); }
    else if (k >= '1' && k <= '8') {
      const tools = ['beam', 'crate', 'ball', 'wheel', 'spring', 'rope', 'pin', 'eraser'];
      game.tool = tools[Number(k) - 1];
      hud.refresh();
    }
  });
}

export function undoLast(game) {
  // Remove the most recently added countable part.
  for (let i = game.parts.length - 1; i >= 0; i--) {
    const p = game.parts[i];
    if (p.kind === 'wreck' || p.kind === 'cart') continue;
    removePart(game, p);
    game.message = 'Undid the last part.';
    game.messageTimer = 2;
    return;
  }
}

export function bindToolbar(game, hud) {
  const $ = (id) => document.getElementById(id);
  document.querySelectorAll('[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      game.tool = btn.dataset.tool;
      if (game.tool === 'wreck') releaseWreck(game);
      hud.refresh();
    });
  });
  $('btn-play').addEventListener('click', () => { setPlaying(game, !game.playing); hud.refresh(); });
  $('btn-reset').addEventListener('click', () => {
    if (game.snapshot) { resetPlay(game); hud.refresh(); }
    else location.reload();
  });
  $('btn-clear').addEventListener('click', () => { clearBuild(game); hud.refresh(); });
  $('btn-undo').addEventListener('click', () => { undoLast(game); hud.refresh(); });
  $('btn-demo').addEventListener('click', () => { loadDemo(game); hud.refresh(); });
  // The start screen's CTA must clear the game state, not just the DOM:
  // hud.refresh() re-shows the overlay whenever game.showStart is true,
  // so a DOM-only hide came back on the next button or select click.
  $('btn-start').addEventListener('click', () => { game.showStart = false; hud.refresh(); });
  $('btn-cart').addEventListener('click', () => { sendCart(game); hud.refresh(); });
  $('btn-wind').addEventListener('click', () => { gustWind(game, game.rng() < 0.5 ? -1 : 1); game.onWind?.(); hud.refresh(); });
  $('btn-speed').addEventListener('click', () => {
    game.speed = game.speed === 1 ? 2 : 1;
    hud.refresh();
  });
  $('btn-mute').addEventListener('click', () => { game.muted = !game.muted; hud.refresh(); });
  $('btn-help').addEventListener('click', () => { game.showHelp = !game.showHelp; hud.refresh(); });
  $('sel-challenge').addEventListener('change', (ev) => {
    setChallenge(game, ev.target.value);
    hud.refresh();
  });
  $('sel-gravity').addEventListener('change', (ev) => { setGravity(game, ev.target.value); hud.refresh(); });
}
