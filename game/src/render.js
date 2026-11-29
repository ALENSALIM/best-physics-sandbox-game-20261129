// Canvas rendering for Tumbleworks. Everything is drawn in code: the
// scrapyard sky, containers, gantry crane, fence, puddles, the parts, the
// wrecking ball, particles and the tower ruler. No images are loaded.

import {
  CRANE_X, CRANE_Y, GAP_LEFT, GAP_RIGHT, GROUND_Y, H, PALETTE, PIT_Y,
  TARGET, W,
} from './config.js';
import { partCenter } from './parts.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, game) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y + 4);
  // Sun.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1120, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 107, 0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(1120, 92, 44, 0, Math.PI * 2);
  ctx.stroke();
  // Clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (const c of game.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 52 * c.s, 18 * c.s, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 34 * c.s, c.y + 6 * c.s, 38 * c.s, 14 * c.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant containers and fence silhouettes.
  ctx.fillStyle = '#5d6b73';
  roundRect(ctx, 60, GROUND_Y - 96, 150, 96, 4);
  ctx.fill();
  ctx.fillStyle = '#71808a';
  roundRect(ctx, 230, GROUND_Y - 70, 120, 70, 4);
  ctx.fill();
  ctx.fillStyle = '#4d5a62';
  roundRect(ctx, 980, GROUND_Y - 110, 170, 110, 4);
  ctx.fill();
  // Container ribs.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 3;
  for (let x = 76; x < 200; x += 18) {
    ctx.beginPath(); ctx.moveTo(x, GROUND_Y - 92); ctx.lineTo(x, GROUND_Y - 4); ctx.stroke();
  }
  // Gantry crane over the wrecking ball anchor.
  ctx.strokeStyle = '#3f4a52';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(CRANE_X - 90, GROUND_Y);
  ctx.lineTo(CRANE_X - 70, CRANE_Y);
  ctx.lineTo(CRANE_X + 70, CRANE_Y);
  ctx.lineTo(CRANE_X + 90, GROUND_Y);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(CRANE_X - 70, CRANE_Y);
  ctx.lineTo(CRANE_X + 70, CRANE_Y);
  ctx.stroke();
  ctx.fillStyle = '#e2574c';
  ctx.fillRect(CRANE_X - 78, CRANE_Y - 8, 26, 16);
  ctx.fillStyle = 'rgba(24, 28, 34, 0.8)';
  roundRect(ctx, CRANE_X - 96, CRANE_Y + 14, 92, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('GANTRY 7', CRANE_X - 88, CRANE_Y + 30);

  // Ground slabs and the chasm.
  ctx.fillStyle = PALETTE.pit;
  ctx.fillRect(GAP_LEFT, GROUND_Y, GAP_RIGHT - GAP_LEFT, H - GROUND_Y);
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, GAP_LEFT, H - GROUND_Y);
  ctx.fillRect(GAP_RIGHT, GROUND_Y, W - GAP_RIGHT, H - GROUND_Y);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y, GAP_LEFT, 10);
  ctx.fillRect(GAP_RIGHT, GROUND_Y, W - GAP_RIGHT, 10);
  // Chasm lips: hazard stripes.
  drawHazard(ctx, GAP_LEFT - 26, GROUND_Y - 4, 26, 8);
  drawHazard(ctx, GAP_RIGHT, GROUND_Y - 4, 26, 8);
  // Puddles.
  ctx.fillStyle = 'rgba(140, 180, 210, 0.55)';
  ctx.beginPath(); ctx.ellipse(140, GROUND_Y + 52, 70, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(980, GROUND_Y + 66, 90, 12, 0, 0, Math.PI * 2); ctx.fill();
  // Fence along the back.
  ctx.strokeStyle = 'rgba(40, 48, 54, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 34);
  ctx.lineTo(W, GROUND_Y - 34);
  ctx.stroke();
  for (let x = 20; x < W; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y - 52);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  // "SCRAPYARD ROW" sign on the left container.
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('SCRAPYARD ROW', 78, GROUND_Y - 62);
  // Launch target zone.
  drawTarget(ctx);
}

function drawHazard(ctx, x, y, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#e8c33c';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#222';
  for (let i = -h; i < w; i += 12) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + 6, y);
    ctx.lineTo(x + i + 12, y);
    ctx.lineTo(x + i + 6, y + h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawTarget(ctx) {
  const { x, w } = TARGET;
  ctx.fillStyle = 'rgba(226, 87, 76, 0.9)';
  ctx.fillRect(x - w / 2, GROUND_Y - 4, w, 8);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, GROUND_Y - 4, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2574c';
  ctx.beginPath();
  ctx.arc(x, GROUND_Y - 4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(24, 28, 34, 0.8)';
  roundRect(ctx, x - 34, GROUND_Y - 34, 68, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TARGET', x, GROUND_Y - 20);
  ctx.textAlign = 'left';
}

function drawBeam(ctx, part) {
  const [a, b] = part.points;
  const c = part.constraints[0];
  if (c && c.broken) return; // snapped beams vanish into the parts below
  ctx.save();
  ctx.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.fillStyle = part.color;
  roundRect(ctx, -len / 2, -4, len, 8, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 6, -1);
  ctx.lineTo(len / 2 - 6, -1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-len / 2 + 6, 1.5);
  ctx.lineTo(len / 2 - 6, 1.5);
  ctx.stroke();
  // Bolt heads.
  ctx.fillStyle = '#5d4423';
  ctx.beginPath(); ctx.arc(-len / 2 + 5, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(len / 2 - 5, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawCrate(ctx, part) {
  const pts = part.points;
  ctx.save();
  ctx.fillStyle = part.color;
  ctx.strokeStyle = '#7d5527';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cross planks.
  ctx.strokeStyle = 'rgba(125, 85, 39, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y);
  ctx.moveTo(pts[1].x, pts[1].y); ctx.lineTo(pts[3].x, pts[3].y);
  ctx.stroke();
  ctx.restore();
}

function drawBall(ctx, part, game) {
  const p = part.points[0];
  ctx.save();
  const grad = ctx.createRadialGradient(p.x - 6, p.y - 7, 3, p.x, p.y, p.radius);
  grad.addColorStop(0, '#eef1f4');
  grad.addColorStop(1, '#8f979e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5c646b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(92, 100, 107, 0.6)';
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawWheel(ctx, part, time) {
  const p = part.points[0];
  const spin = (p.x * 0.05 + time * 0.02) % (Math.PI * 2);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = PALETTE.rubber;
  ctx.beginPath();
  ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9aa2a8';
  ctx.beginPath();
  ctx.arc(0, 0, p.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2e33';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * p.radius * 0.45, Math.sin(a) * p.radius * 0.45);
    ctx.lineTo(Math.cos(a) * p.radius * 0.9, Math.sin(a) * p.radius * 0.9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpring(ctx, part) {
  const [a, b] = part.points;
  ctx.save();
  ctx.strokeStyle = part.color;
  ctx.lineWidth = 3;
  const coils = 7;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  for (let i = 1; i < coils; i++) {
    const t = i / coils;
    const off = (i % 2 === 0 ? 1 : -1) * 7;
    ctx.lineTo(a.x + dx * t + nx * off, a.y + dy * t + ny * off);
  }
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

function drawRope(ctx, part) {
  const pts = part.points;
  ctx.save();
  ctx.strokeStyle = part.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

function drawWreck(ctx, part) {
  const pts = part.points;
  const ball = part.ball;
  ctx.save();
  ctx.strokeStyle = '#6b6f75';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  // Striped wrecking ball.
  ctx.translate(ball.x, ball.y);
  ctx.fillStyle = '#3a3f45';
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#e8c33c';
  ctx.fillRect(-ball.radius, -8, ball.radius * 2, 16);
  ctx.fillStyle = '#e2574c';
  ctx.fillRect(-ball.radius, 8, ball.radius * 2, 8);
  ctx.restore();
  ctx.strokeStyle = '#22262a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawCart(ctx, part) {
  const [w1, w2, bed1, bed2] = part.points;
  ctx.save();
  ctx.strokeStyle = '#8a4d16';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w1.x, w1.y); ctx.lineTo(bed1.x, bed1.y);
  ctx.moveTo(w2.x, w2.y); ctx.lineTo(bed2.x, bed2.y);
  ctx.moveTo(bed1.x, bed1.y); ctx.lineTo(bed2.x, bed2.y);
  ctx.stroke();
  ctx.fillStyle = '#d97b2b';
  ctx.beginPath();
  ctx.moveTo(bed1.x - 6, bed1.y);
  ctx.lineTo(bed2.x + 6, bed2.y);
  ctx.lineTo(bed2.x + 2, bed2.y - 12);
  ctx.lineTo(bed1.x - 2, bed1.y - 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2ead8';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const c = partCenter(part);
  ctx.fillText('CART', c.x, bed1.y - 16);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawPin(ctx, part) {
  const p = part.points[0];
  ctx.save();
  ctx.fillStyle = PALETTE.accent;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPart(ctx, part, game) {
  if (part.kind === 'beam') drawBeam(ctx, part);
  else if (part.kind === 'crate') drawCrate(ctx, part);
  else if (part.kind === 'ball') drawBall(ctx, part, game);
  else if (part.kind === 'wheel') drawWheel(ctx, part, game.world.time);
  else if (part.kind === 'spring') drawSpring(ctx, part);
  else if (part.kind === 'rope') drawRope(ctx, part);
  else if (part.kind === 'wreck') drawWreck(ctx, part);
  else if (part.kind === 'cart') {
    drawWheel(ctx, { points: [part.points[0]] }, game.world.time);
    drawWheel(ctx, { points: [part.points[1]] }, game.world.time);
    drawCart(ctx, part);
  } else if (part.kind === 'pin') drawPin(ctx, part);
  // Selection ring.
  if (game.selected === part) {
    const c = partCenter(part);
    ctx.save();
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawParticles(ctx, game) {
  for (const p of game.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    if (p.kind === 'star') {
      ctx.fillStyle = '#ffd66b';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#b8a888';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + p.life * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawRuler(ctx, game) {
  // Height ruler on the right side for the Tower challenge.
  ctx.save();
  ctx.fillStyle = 'rgba(24, 28, 34, 0.75)';
  ctx.fillRect(W - 66, 90, 54, GROUND_Y - 120);
  ctx.strokeStyle = '#f2ead8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W - 40, 100);
  ctx.lineTo(W - 40, GROUND_Y - 34);
  ctx.stroke();
  ctx.fillStyle = '#f2ead8';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let m = 0; m <= 12; m++) {
    const y = GROUND_Y - 34 - m * 40;
    if (y < 104) break;
    ctx.beginPath();
    ctx.moveTo(W - 46, y);
    ctx.lineTo(W - 34, y);
    ctx.stroke();
    ctx.fillText(`${m}m`, W - 24, y + 4);
  }
  ctx.restore();
}

export function drawWorld(ctx, game) {
  drawBackground(ctx, game);
  for (const part of game.parts) drawPart(ctx, part, game);
  drawParticles(ctx, game);
  drawRuler(ctx, game);
  // Wind streaks while a gust blows.
  if (game.world.wind !== 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    const dir = Math.sign(game.world.wind);
    for (let i = 0; i < 6; i++) {
      const y = 120 + i * 70;
      const x = ((game.world.stepCount * 9 + i * 211) % 1400) - 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 46 * dir, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Ghost preview while placing a beam.
  if (game.preview) {
    const { x1, y1, x2, y2, kind } = game.preview;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = PALETTE.wood;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }
}
