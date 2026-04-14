/**
 * Web Audio API sound synthesizer — no audio files needed.
 * AudioContext is created lazily on first play (requires prior user gesture).
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      ctx = new (
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      )();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function isSoundMuted(): boolean {
  try { return localStorage.getItem("sl_muted") === "1"; } catch { return false; }
}
export function toggleSoundMute(): boolean {
  try {
    const next = !isSoundMuted();
    localStorage.setItem("sl_muted", next ? "1" : "0");
    return next;
  } catch { return false; }
}

// ── Primitives ────────────────────────────────────────────────────────────────

type OscType = OscillatorType;
interface Tone {
  freq: number;
  dur: number;
  delay?: number;
  vol?: number;
  type?: OscType;
  freqEnd?: number; // glide to this frequency
}

function playTones(tones: Tone[]) {
  const c = getCtx();
  if (!c || isSoundMuted()) return;
  const now = c.currentTime + 0.01;

  tones.forEach(({ freq, dur, delay = 0, vol = 0.22, type = "sine", freqEnd }) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.connect(gain);
    gain.connect(c.destination);

    osc.type = type;
    const t = now + delay;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur * 0.85);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.start(t);
    osc.stop(t + dur + 0.06);
  });
}

function playNoise(delay = 0, dur = 0.3, vol = 0.12, bandFreq = 150) {
  const c = getCtx();
  if (!c || isSoundMuted()) return;
  const len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

  const src = c.createBufferSource();
  src.buffer = buf;
  const filt = c.createBiquadFilter();
  filt.type = "lowpass";
  filt.frequency.value = bandFreq;
  const gain = c.createGain();
  src.connect(filt);
  filt.connect(gain);
  gain.connect(c.destination);

  const t = c.currentTime + 0.01 + delay;
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.start(t);
  src.stop(t + dur + 0.06);
}

// ── Game sounds ───────────────────────────────────────────────────────────────

export const SOUNDS = {

  // 🎲 Dice — rising arpeggio win / descending thud loss
  dice: {
    win: () => playTones([
      { freq: 523,  dur: 0.10, delay: 0.00 },
      { freq: 659,  dur: 0.10, delay: 0.10 },
      { freq: 784,  dur: 0.10, delay: 0.20 },
      { freq: 1047, dur: 0.38, delay: 0.30, vol: 0.28 },
    ]),
    loss: () => playTones([
      { freq: 300, dur: 0.18, delay: 0.00, type: "triangle", vol: 0.18 },
      { freq: 240, dur: 0.18, delay: 0.18, type: "triangle", vol: 0.16 },
      { freq: 180, dur: 0.32, delay: 0.36, type: "triangle", vol: 0.14 },
    ]),
  },

  // 🚀 Crash — ascending sweep + bright win bells / rumble explosion loss
  crash: {
    win: () => {
      playTones([{ freq: 300, dur: 0.55, delay: 0.00, type: "sawtooth", vol: 0.08, freqEnd: 1200 }]);
      playTones([
        { freq: 1047, dur: 0.12, delay: 0.50 },
        { freq: 1319, dur: 0.12, delay: 0.62 },
        { freq: 1568, dur: 0.42, delay: 0.74, vol: 0.28 },
      ]);
    },
    loss: () => {
      playNoise(0, 0.55, 0.18, 220);
      playTones([{ freq: 140, dur: 0.65, delay: 0.00, type: "sawtooth", vol: 0.22, freqEnd: 35 }]);
    },
  },

  // 🪙 Coin Flip — two quick bright pings win / single low thud loss
  coinflip: {
    win: () => playTones([
      { freq: 880,  dur: 0.12, delay: 0.00, vol: 0.22 },
      { freq: 1175, dur: 0.32, delay: 0.14, vol: 0.26 },
    ]),
    loss: () => {
      playTones([{ freq: 180, dur: 0.38, delay: 0, type: "triangle", vol: 0.2 }]);
      playNoise(0, 0.15, 0.06, 100);
    },
  },

  // 🎰 Slots — jackpot cascade + shimmer win / sad trombone loss
  slots: {
    win: () => {
      const cascade = [523, 659, 784, 880, 1047, 1175, 1319, 1568];
      playTones(cascade.map((f, i) => ({ freq: f, dur: 0.12, delay: i * 0.075, vol: 0.2 })));
      playTones([
        { freq: 2093, dur: 0.3, delay: 0.65, vol: 0.16 },
        { freq: 2637, dur: 0.5, delay: 0.85, vol: 0.18 },
      ]);
    },
    loss: () => playTones([
      { freq: 349, dur: 0.28, delay: 0.00, type: "sawtooth", vol: 0.15 },
      { freq: 277, dur: 0.28, delay: 0.28, type: "sawtooth", vol: 0.15 },
      { freq: 220, dur: 0.42, delay: 0.56, type: "sawtooth", vol: 0.13 },
    ]),
  },

  // 🎡 Roulette — elegant three-note chime win / descending ball drop loss
  roulette: {
    win: () => playTones([
      { freq: 659,  dur: 0.16, delay: 0.00 },
      { freq: 784,  dur: 0.16, delay: 0.16 },
      { freq: 1047, dur: 0.48, delay: 0.32, vol: 0.28 },
    ]),
    loss: () => {
      playTones([{ freq: 220, dur: 0.55, delay: 0, type: "triangle", vol: 0.18, freqEnd: 80 }]);
      playNoise(0, 0.12, 0.05, 80);
    },
  },

  // 💣 Mines — relief arpeggio win / mine explosion loss
  mines: {
    win: () => playTones([
      { freq: 392, dur: 0.12, delay: 0.00, type: "triangle" },
      { freq: 523, dur: 0.12, delay: 0.12, type: "triangle" },
      { freq: 659, dur: 0.12, delay: 0.24, type: "triangle" },
      { freq: 784, dur: 0.38, delay: 0.36, vol: 0.26 },
    ]),
    loss: () => {
      playNoise(0.00, 0.45, 0.22, 300);
      playNoise(0.05, 0.30, 0.16, 80);
      playTones([{ freq: 90, dur: 0.55, delay: 0, type: "sawtooth", vol: 0.22, freqEnd: 28 }]);
    },
  },

  // 🎯 Plinko — descending bouncy melody win / low plonk loss
  plinko: {
    win: () => playTones([
      { freq: 1047, dur: 0.10, delay: 0.00 },
      { freq: 880,  dur: 0.10, delay: 0.10 },
      { freq: 784,  dur: 0.10, delay: 0.20 },
      { freq: 659,  dur: 0.10, delay: 0.30 },
      { freq: 523,  dur: 0.10, delay: 0.40 },
      { freq: 784,  dur: 0.40, delay: 0.50, vol: 0.26 },
    ]),
    loss: () => {
      playTones([{ freq: 140, dur: 0.42, delay: 0, type: "triangle", vol: 0.18 }]);
      playNoise(0, 0.12, 0.06, 90);
    },
  },

  // 🎠 Wheel — big ascending fanfare win / descending drone loss
  wheel: {
    win: () => playTones([
      { freq: 523,  dur: 0.10, delay: 0.00 },
      { freq: 659,  dur: 0.10, delay: 0.10 },
      { freq: 784,  dur: 0.10, delay: 0.20 },
      { freq: 1047, dur: 0.10, delay: 0.30 },
      { freq: 1319, dur: 0.52, delay: 0.40, vol: 0.30 },
    ]),
    loss: () => playTones([
      { freq: 380, dur: 0.65, delay: 0, type: "sawtooth", vol: 0.14, freqEnd: 110 },
    ]),
  },

  // 🃏 HiLo — card-flip pop + ascending win / flat buzzer loss
  hilo: {
    win: () => {
      playTones([{ freq: 1200, dur: 0.04, delay: 0, type: "square", vol: 0.1 }]);
      playTones([
        { freq: 880,  dur: 0.10, delay: 0.06 },
        { freq: 1047, dur: 0.10, delay: 0.16 },
        { freq: 1319, dur: 0.36, delay: 0.26, vol: 0.26 },
      ]);
    },
    loss: () => {
      playTones([{ freq: 1200, dur: 0.04, delay: 0, type: "square", vol: 0.1 }]);
      playTones([{ freq: 220, dur: 0.32, delay: 0.06, type: "square", vol: 0.14 }]);
    },
  },

  // ♠ Blackjack — card-deal click + rising win chime / heavy thud loss
  blackjack: {
    win: () => {
      playTones([{ freq: 1400, dur: 0.03, delay: 0, type: "square", vol: 0.08 }]);
      playTones([
        { freq: 659,  dur: 0.10, delay: 0.05 },
        { freq: 880,  dur: 0.10, delay: 0.15 },
        { freq: 1175, dur: 0.10, delay: 0.25 },
        { freq: 1568, dur: 0.40, delay: 0.35, vol: 0.28 },
      ]);
    },
    loss: () => {
      playTones([{ freq: 1400, dur: 0.03, delay: 0, type: "square", vol: 0.08 }]);
      playTones([
        { freq: 260, dur: 0.22, delay: 0.05, type: "triangle", vol: 0.18 },
        { freq: 200, dur: 0.22, delay: 0.26, type: "triangle", vol: 0.15 },
        { freq: 150, dur: 0.36, delay: 0.48, type: "triangle", vol: 0.12 },
      ]);
    },
  },

  // 🗼 Tower — ascending climb beeps win / falling boom loss
  tower: {
    win: () => {
      const steps = [392, 494, 587, 698, 784, 988, 1175];
      playTones(steps.map((f, i) => ({ freq: f, dur: 0.09, delay: i * 0.07, vol: 0.16, type: "square" as OscType })));
      playTones([{ freq: 1568, dur: 0.48, delay: 0.52, vol: 0.28 }]);
    },
    loss: () => {
      playNoise(0, 0.40, 0.18, 180);
      playTones([{ freq: 200, dur: 0.55, delay: 0, type: "sawtooth", vol: 0.20, freqEnd: 50 }]);
    },
  },

  // 🔢 Keno — building beeps + fanfare win / short flat buzz loss
  keno: {
    win: () => {
      const beeps = [523, 587, 659, 698, 784];
      playTones(beeps.map((f, i) => ({
        freq: f, dur: 0.08, delay: i * 0.07, vol: 0.16, type: "square" as OscType,
      })));
      playTones([
        { freq: 784,  dur: 0.10, delay: 0.40 },
        { freq: 1047, dur: 0.10, delay: 0.50 },
        { freq: 1319, dur: 0.52, delay: 0.60, vol: 0.28 },
      ]);
    },
    loss: () => playTones([
      { freq: 260, dur: 0.38, delay: 0, type: "square", vol: 0.13 },
    ]),
  },
};
