// DOM HUD for Tumbleworks: toolbar active states, score/parts/gravity/
// timer readouts, the centre message line, and the start/help overlays.
// The canvas draws the yard; the DOM draws the chrome so text stays crisp.

import { BUDGET, CHALLENGES } from './config.js';
import { countParts } from './world.js';
import { towerHeightM } from './world.js';

export function makeHud(game) {
  const $ = (id) => document.getElementById(id);
  const els = {
    score: $('hud-score'),
    parts: $('hud-parts'),
    timer: $('hud-timer'),
    challenge: $('hud-challenge'),
    message: $('hud-message'),
    playBtn: $('btn-play'),
    speedBtn: $('btn-speed'),
    muteBtn: $('btn-mute'),
    cartBtn: $('btn-cart'),
    start: $('overlay-start'),
    help: $('overlay-help'),
    over: $('overlay-over'),
    overTitle: $('over-title'),
    overText: $('over-text'),
  };

  function refresh() {
    document.querySelectorAll('[data-tool]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === game.tool);
    });
    els.score.textContent = `Score ${game.score}`;
    const used = countParts(game);
    els.parts.textContent = game.challenge === 'free'
      ? `Parts ${used} / ∞`
      : `Parts ${used} / ${BUDGET}`;
    els.timer.textContent = `⏱ ${game.timer.toFixed(1)}s`;
    const gravSel = $('sel-gravity');
    if (gravSel && gravSel.value !== game.gravityKey) gravSel.value = game.gravityKey;
    const chSel = $('sel-challenge');
    if (chSel && chSel.value !== game.challenge) chSel.value = game.challenge;
    const ch = CHALLENGES[game.challenge];
    let extra = '';
    if (game.challenge === 'tower') extra = ` · Tower ${towerHeightM(game).toFixed(1)} m`;
    if (game.challenge === 'launch' && game.launchResult) {
      extra = ` · Landed ${game.launchResult.distance.toFixed(0)} px off`;
    }
    if (game.challenge === 'bridge' && game.cartMadeIt) extra = ' · Cart made it!';
    els.challenge.textContent = `${ch.name}${extra}`;
    els.message.textContent = game.message;
    els.message.style.opacity = game.messageTimer > 0 ? '1' : '0.25';
    els.playBtn.textContent = game.playing ? '⏸ Pause' : '▶ Play';
    els.speedBtn.textContent = `${game.speed}x`;
    els.muteBtn.textContent = game.muted ? '🔇 Muted' : '🔊 Sound';
    els.cartBtn.disabled = game.challenge !== 'bridge';
    els.cartBtn.style.opacity = game.challenge === 'bridge' ? '1' : '0.45';
    els.start.style.display = game.showStart ? 'flex' : 'none';
    els.help.style.display = game.showHelp ? 'flex' : 'none';
    const over = game.challengeDone || game.overReason;
    els.over.style.display = over ? 'flex' : 'none';
    if (over) {
      if (game.challengeDone) {
        els.overTitle.textContent = 'Challenge complete!';
        els.overText.textContent = `Score ${game.score} — press R to rebuild or keep playing in Free Play.`;
      } else {
        els.overTitle.textContent = 'It came down!';
        els.overText.textContent = `${game.message} Press R to rebuild.`;
      }
    }
  }

  return { refresh, els };
}
