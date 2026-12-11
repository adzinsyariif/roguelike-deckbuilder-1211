// Tiny synthesized sound for Emberfall: WebAudio oscillator blips, no audio files,
// no network. The context starts on the first user gesture; a mute toggle silences it.
// All tones run through one master gain, so muting cuts even a tone already playing.
let ctx = null;
let master = null;
let muted = false;

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 1;
  return muted;
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (muted) return null;
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, dur, type, vol, when = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(master ?? ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur);
}

export function playSound(kind) {
  if (muted) return;
  switch (kind) {
    case 'attack': tone(190, 0.09, 'square', 0.12); tone(120, 0.12, 'sawtooth', 0.1, 0.02); break;
    case 'skill': tone(520, 0.1, 'sine', 0.1); tone(760, 0.12, 'sine', 0.08, 0.05); break;
    case 'power': tone(330, 0.14, 'triangle', 0.12); tone(495, 0.18, 'triangle', 0.1, 0.07); break;
    case 'hit': tone(90, 0.16, 'sawtooth', 0.16); break;
    case 'coin': tone(880, 0.08, 'sine', 0.09); tone(1320, 0.12, 'sine', 0.07, 0.06); break;
    case 'heal': tone(440, 0.12, 'sine', 0.09); tone(660, 0.16, 'sine', 0.08, 0.08); break;
    case 'win': [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.09)); break;
    case 'lose': [330, 262, 196].forEach((f, i) => tone(f, 0.22, 'sawtooth', 0.08, i * 0.11)); break;
    default: tone(440, 0.07, 'sine', 0.07); break;
  }
}
