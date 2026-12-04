// Tiny WebAudio synth — scan pings, discovery chimes and thrust rumble, no audio files.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
    return ctx;
  }
  function tone(freq, dur, type, gain, slide) {
    const ac = ensure(); if (!ac) return;
    const osc = ac.createOscillator(); const g = ac.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.06, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(g); g.connect(ac.destination); osc.start(); osc.stop(ac.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    scan() { tone(880, 0.18, 'sine', 0.05, 1320); },
    discovery() { tone(523, 0.16, 'triangle', 0.07); setTimeout(() => tone(784, 0.22, 'triangle', 0.07), 110); },
    artifact() { tone(392, 0.2, 'triangle', 0.08); setTimeout(() => tone(659, 0.3, 'triangle', 0.08), 130); },
    hurt() { tone(140, 0.25, 'sawtooth', 0.07, 70); },
    coin() { tone(1046, 0.12, 'square', 0.04); },
  };
}
