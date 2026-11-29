// Gravitasi — Sandbox Runtuh: synthesised WebAudio sounds, no audio files.
// Created lazily on first user gesture; M toggles mute.
export function createAudio() {
  let ac = null, muted = false;
  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
    if (ac && ac.state === 'suspended') ac.resume();
    return ac;
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ctx(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  function noise(dur, vol, freq) {
    if (muted) return;
    const c = ctx(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start();
  }
  return {
    unlock() { ctx(); },
    toggleMute() { muted = !muted; return muted; },
    thud(v) { noise(0.12, Math.min(0.5, 0.1 + v * 0.001), 300); },
    coin() { tone(880, 0.09, 'sine', 0.18); setTimeout(() => tone(1318, 0.14, 'sine', 0.18), 70); },
    boom() { noise(0.5, 0.6, 180); tone(70, 0.4, 'sine', 0.4, 35); },
    pop() { tone(520, 0.08, 'triangle', 0.2, 900); },
    goal() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.22), i * 110)); },
    place() { tone(320, 0.06, 'square', 0.08, 240); },
  };
}
