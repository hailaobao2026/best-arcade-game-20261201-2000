// Tiny synthesised sound effects: no audio files, no network.
// The AudioContext is created on the first user gesture, so the
// game stays silent until the player starts it (and in screenshots).
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, slideTo) {
    if (!ensure()) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.9, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur) {
    if (!ensure()) return;
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.9, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    catch(combo) {
      // Pitch climbs with the combo, so a streak sounds like one.
      const base = 520 + Math.min(combo, 24) * 22;
      tone(base, 0.09, 'sine', base * 1.6);
    },
    nova(combo) {
      const base = 660 + Math.min(combo, 24) * 18;
      tone(base, 0.12, 'triangle', base * 1.5);
      tone(base * 2, 0.16, 'sine', base * 2.4);
    },
    shield() { tone(420, 0.18, 'triangle', 840); },
    shieldBreak() { tone(300, 0.2, 'square', 120); noise(0.12); },
    explosion() { noise(0.35); tone(160, 0.3, 'sawtooth', 55); },
    waveUp() {
      tone(523, 0.1, 'triangle');
      setTimeout(() => tone(659, 0.1, 'triangle'), 90);
      setTimeout(() => tone(784, 0.18, 'triangle'), 180);
    },
    gameOver() {
      tone(392, 0.22, 'triangle', 370);
      setTimeout(() => tone(311, 0.22, 'triangle', 294), 200);
      setTimeout(() => tone(233, 0.45, 'triangle', 180), 400);
    },
  };
}
