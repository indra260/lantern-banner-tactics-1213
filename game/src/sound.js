// Tiny WebAudio lantern chimes, synthesised in code: no audio files, no
// network, and every cue is short enough to sit under a tactics turn.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.05, when = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  if (ac.state === "suspended") ac.resume();
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const start = ac.currentTime + when;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(gain, start);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export const sfx = {
  select() { tone(660, 0.07, "triangle", 0.035); },
  move() { tone(330, 0.06, "sine", 0.025); tone(392, 0.06, "sine", 0.02, 0.05); },
  hit() { tone(180, 0.12, "square", 0.04); tone(90, 0.16, "sine", 0.05, 0.02); },
  crit() { tone(880, 0.1, "triangle", 0.05); tone(1320, 0.16, "triangle", 0.045, 0.07); },
  miss() { tone(520, 0.09, "sine", 0.03); tone(380, 0.12, "sine", 0.025, 0.06); },
  heal() { tone(523, 0.14, "sine", 0.04); tone(784, 0.2, "sine", 0.035, 0.09); },
  ability() { tone(440, 0.1, "triangle", 0.04); tone(587, 0.14, "triangle", 0.04, 0.08); },
  fall() { tone(220, 0.3, "sawtooth", 0.03); tone(147, 0.4, "sine", 0.04, 0.12); },
  turn() { tone(392, 0.1, "triangle", 0.035); tone(523, 0.14, "triangle", 0.035, 0.09); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.24, "triangle", 0.045, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, "sine", 0.04, i * 0.16)); },
};
