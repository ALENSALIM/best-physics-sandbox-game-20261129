// Challenge scoring for Tumbleworks, kept apart from the world step so
// the rules for each challenge read in one place. Called once per frame
// from the world step while the game is playing.

import { GAP_RIGHT, GROUND_Y, TARGET } from './config.js';
import { burst, towerHeightM } from './world.js';
import { partCenter } from './parts.js';

export function scoreChallenges(game) {
  const { challenge } = game;
  if (challenge === 'bridge') scoreBridge(game);
  else if (challenge === 'tower') scoreTower(game);
  else if (challenge === 'launch') scoreLaunch(game);
}

function scoreBridge(game) {
  if (!game.cartSent || !game.cart || game.cartMadeIt) return;
  const c = partCenter(game.cart);
  if (c.x > GAP_RIGHT + 30 && c.y > GROUND_Y - 80) {
    game.cartMadeIt = true;
    const unbroken = game.parts.filter(
      (p) => p.kind === 'beam' && p.constraints.every((k) => !k.broken),
    ).length;
    game.score += 500 + unbroken * 25;
    game.message = `Cart made it! +500, ${unbroken} beams unbroken.`;
    game.messageTimer = 4;
    game.challengeDone = true;
    burst(game, c.x, c.y - 20, 'star', 16);
    game.onChime?.();
  } else if (c.y > GROUND_Y + 40 && !game.challengeDone) {
    game.message = 'The cart fell in the chasm! Rebuild the bridge.';
    game.messageTimer = 4;
  }
}

function scoreTower(game) {
  if (!game.playing || game.towerSettled) return;
  const h = towerHeightM(game);
  game.towerBest = Math.max(game.towerBest, h);
  game.towerTimer += 1 / 60;
  if (game.towerTimer >= 5) {
    game.towerSettled = true;
    const stillUp = towerHeightM(game) >= game.towerBest * 0.6;
    if (stillUp) {
      game.score = Math.round(game.towerBest * 100);
      game.message = `Tower stands at ${game.towerBest.toFixed(1)} m! Score ${game.score}.`;
      game.challengeDone = true;
      burst(game, 300, GROUND_Y - game.towerBest * 40, 'star', 16);
      game.onChime?.();
    } else {
      game.message = `Tower down! Best height ${game.towerBest.toFixed(1)} m.`;
      game.overReason = 'tower fell';
    }
    game.messageTimer = 4;
  }
}

function scoreLaunch(game) {
  if (!game.launchBall || game.launchResult) return;
  const b = game.launchBall.points[0];
  const speed = Math.hypot(b.x - b.px, b.y - b.py);
  const resting = Math.abs(b.y + b.radius - GROUND_Y) < 2 && speed < 0.6;
  if (resting || b.y > GROUND_Y + 30) {
    const d = Math.abs(b.x - TARGET.cx);
    game.launchResult = { distance: d, x: b.x };
    if (d <= TARGET.w / 2) {
      game.score = Math.max(0, 500 - Math.round(d * 2));
      game.message = `Bullseye! ${d.toFixed(0)} px from centre — score ${game.score}.`;
      game.challengeDone = true;
      burst(game, b.x, b.y - 20, 'star', 18);
      game.onChime?.();
    } else {
      game.score = Math.max(0, 300 - Math.round(d));
      game.message = `Landed ${d.toFixed(0)} px from the target — score ${game.score}.`;
    }
    game.messageTimer = 4;
  }
}

export function challengeGoalText(id) {
  return {
    bridge: 'Build a bridge across the chasm, then send the cart. +500 if it makes it.',
    tower: 'Build the tallest tower that still stands 5 s after you press Play.',
    launch: 'Build a ramp and fling the steel ball into the red target zone.',
    free: 'No budget, no goal. Build it, break it, wreck it.',
  }[id] ?? '';
}
