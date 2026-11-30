// Emberfall Vale — sound: every effect is synthesized with WebAudio, no
// audio files. A tiny ambient layer (birds by day, crickets by night) keeps
// the vale alive without ever fetching anything.
export function createAudio() {
  return { ctx: null, muted: false, ambientTimer: 0, master: null };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.35;
    audio.master.connect(audio.ctx.destination);
  } catch {
    audio.ctx = null;
  }
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensure(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.35;
}

function tone(audio, freq, dur, type, vol, slideTo) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noise(audio, dur, vol, lowFreq) {
  const ctx = ensure(audio);
  if (!ctx || audio.muted) return;
  const now = ctx.currentTime;
  const length = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  src.start(now);
}

export const sfx = {
  chop(audio) {
    noise(audio, 0.09, 0.5, 900);
    tone(audio, 140, 0.08, 'triangle', 0.4, 70);
  },
  pickup(audio) {
    tone(audio, 660, 0.09, 'sine', 0.35, 990);
  },
  craft(audio) {
    tone(audio, 523, 0.12, 'triangle', 0.35);
    setTimeout(() => tone(audio, 784, 0.16, 'triangle', 0.35), 90);
  },
  cook(audio) {
    tone(audio, 440, 0.1, 'sine', 0.3, 660);
    noise(audio, 0.25, 0.12, 2400);
  },
  eat(audio) {
    tone(audio, 300, 0.08, 'sine', 0.3, 420);
    setTimeout(() => tone(audio, 360, 0.08, 'sine', 0.25, 480), 110);
  },
  hurt(audio) {
    tone(audio, 180, 0.25, 'sawtooth', 0.4, 70);
  },
  swing(audio) {
    noise(audio, 0.12, 0.25, 1800);
  },
  wolfHit(audio) {
    tone(audio, 220, 0.15, 'square', 0.3, 110);
  },
  howl(audio) {
    tone(audio, 420, 1.1, 'sine', 0.16, 640);
    setTimeout(() => tone(audio, 520, 0.9, 'sine', 0.1, 380), 250);
  },
  denied(audio) {
    tone(audio, 160, 0.14, 'square', 0.25, 120);
  },
  dawn(audio) {
    tone(audio, 392, 0.3, 'sine', 0.25);
    setTimeout(() => tone(audio, 523, 0.3, 'sine', 0.25), 180);
    setTimeout(() => tone(audio, 659, 0.45, 'sine', 0.25), 360);
  },
};

/** Occasional ambient chirps: birds while the sun is up, crickets at night. */
export function tickAmbient(audio, state, dt) {
  if (!audio.ctx || audio.muted) return;
  audio.ambientTimer -= dt;
  if (audio.ambientTimer > 0) return;
  audio.ambientTimer = 2.5 + Math.random() * 4;
  const night = state.light < 0.5;
  if (night) {
    tone(audio, 2100 + Math.random() * 600, 0.06, 'sine', 0.05);
    setTimeout(() => tone(audio, 2100 + Math.random() * 600, 0.06, 'sine', 0.04), 140);
  } else if (Math.random() < 0.6) {
    const base = 1800 + Math.random() * 1200;
    tone(audio, base, 0.09, 'sine', 0.06, base * 1.4);
    setTimeout(() => tone(audio, base * 1.2, 0.07, 'sine', 0.05), 120);
  }
}
