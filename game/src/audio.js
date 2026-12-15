// Synthesised sound for Twin Lanterns: no audio files, just oscillators and a
// soft master gain. The context is created on the first user gesture, as
// browsers require, and every cue is a short pitched envelope.

let context = null;
let master = null;

function ensureContext() {
  if (context) {
    if (context.state === "suspended") context.resume();
    return context;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  context = new AudioCtor();
  master = context.createGain();
  master.gain.value = 0.42;
  const gentle = context.createBiquadFilter();
  gentle.type = "lowpass";
  gentle.frequency.value = 5200;
  master.connect(gentle);
  gentle.connect(context.destination);
  return context;
}

/** Call from any click or key press so later cues are allowed to sound. */
export function unlockAudio() {
  ensureContext();
}

function tone({ freq, at = 0, length = 0.18, type = "sine", gain = 0.5, slideTo = null }) {
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + length);
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(gain, start + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(env);
  env.connect(master);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

// A pentatonic ladder: consecutive finds climb it, so a streak literally rises.
const FIND_LADDER = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];

/** Bright two-note chime on a find; pitch climbs with the current streak. */
export function playFind(streak) {
  const step = FIND_LADDER[Math.min(streak, FIND_LADDER.length - 1)];
  tone({ freq: step, length: 0.22, type: "triangle", gain: 0.55 });
  tone({ freq: step * 1.5, at: 0.055, length: 0.26, type: "sine", gain: 0.34 });
  tone({ freq: step * 2, at: 0.1, length: 0.3, type: "sine", gain: 0.16 });
}

/** Low, short buzz for a wrong mark, sliding down as the penalty lands. */
export function playWrong() {
  tone({ freq: 196, length: 0.2, type: "sawtooth", gain: 0.16, slideTo: 130.81 });
  tone({ freq: 98, length: 0.22, type: "square", gain: 0.07, slideTo: 73.42 });
}

/** A soft lantern ping when a hint is lit. */
export function playHint() {
  tone({ freq: 1318.51, length: 0.34, type: "sine", gain: 0.3 });
  tone({ freq: 1975.53, at: 0.07, length: 0.4, type: "sine", gain: 0.14 });
}

/** Quiet tick for the final seconds of the clock. */
export function playTick() {
  tone({ freq: 987.77, length: 0.07, type: "square", gain: 0.08 });
}

/** Small wooden click for buttons and scene cards. */
export function playClick() {
  tone({ freq: 659.25, length: 0.08, type: "triangle", gain: 0.22, slideTo: 523.25 });
}

/** Rising arpeggio when a scene is completed. */
export function playComplete() {
  [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
    tone({ freq, at: i * 0.09, length: 0.42, type: "triangle", gain: 0.4 });
  });
  tone({ freq: 1567.98, at: 0.48, length: 0.7, type: "sine", gain: 0.22 });
}

/** Descending phrase when the clock runs out. */
export function playTimeUp() {
  [392, 329.63, 261.63, 196].forEach((freq, i) => {
    tone({ freq, at: i * 0.14, length: 0.34, type: "triangle", gain: 0.34 });
  });
}
