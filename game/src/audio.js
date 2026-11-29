// Synthesised WebAudio sounds for Tumbleworks. No audio files, no
// network: every sound is an oscillator/noise burst shaped in code.

export function makeAudio(game) {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null) {
    if (game.muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, vol = 0.4, lowpass = 800) {
    if (game.muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  }

  return {
    click() { tone(660, 0.06, 'square', 0.2); },
    place() { tone(320, 0.09, 'triangle', 0.35, 210); noise(0.05, 0.15, 1200); },
    thud(speed) { noise(0.12, Math.min(0.5, speed / 30), 500); tone(90, 0.12, 'sine', 0.4, 55); },
    snap() { noise(0.08, 0.5, 2400); tone(180, 0.1, 'sawtooth', 0.25, 60); },
    chime() { tone(523, 0.25, 'sine', 0.4); setTimeout(() => tone(659, 0.3, 'sine', 0.4), 110); setTimeout(() => tone(784, 0.45, 'sine', 0.4), 220); },
    wind() { noise(0.7, 0.25, 900); },
    creak() { tone(140, 0.2, 'sawtooth', 0.12, 90); },
  };
}
