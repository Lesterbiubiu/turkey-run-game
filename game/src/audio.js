/* Don't Be Dinner! — all sounds are synthesised with WebAudio. No audio files. */
'use strict';

/* SoundFX: tiny synth for gobbles, jumps, coins, crashes and fanfares. */
const SoundFX = {
  audioContext: null,
  muted: false,

  /* create (or resume) the context on the first user gesture */
  ensure() {
    if (!this.audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      this.audioContext = new AudioContext();
    }
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
    return true;
  },

  /* one oscillator blip: frequency slides from `from` to `to` over `seconds` */
  tone(from, to, seconds, type, volume, delay) {
    if (this.muted || !this.ensure()) return;
    const ctx = this.audioContext;
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(volume || 0.18, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  },

  /* a burst of filtered noise, for thuds and feather poofs */
  noise(seconds, volume, delay) {
    if (this.muted || !this.ensure()) return;
    const ctx = this.audioContext;
    const start = ctx.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume || 0.25, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
  },

  click() { this.tone(660, 520, 0.06, 'square', 0.08); },

  jump() { this.tone(280, 640, 0.14, 'sine', 0.16); },

  doubleJump() { this.tone(420, 880, 0.12, 'triangle', 0.14); },

  coin() {
    this.tone(988, 988, 0.07, 'sine', 0.14);
    this.tone(1319, 1319, 0.12, 'sine', 0.14, 0.07);
  },

  feather() {
    this.tone(523, 784, 0.1, 'triangle', 0.14);
    this.tone(784, 1047, 0.14, 'triangle', 0.14, 0.09);
  },

  thud() {
    this.noise(0.22, 0.3);
    this.tone(160, 55, 0.22, 'sine', 0.25);
  },

  gobble() {
    /* gobble-gobble: four quick low clucks */
    const clucks = [0, 0.11, 0.22, 0.38];
    for (let i = 0; i < clucks.length; i++) {
      this.tone(320, 130, 0.09, 'sawtooth', 0.12, clucks[i]);
    }
  },

  fanfare() {
    const notes = [523, 659, 784, 1047];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], notes[i], 0.22, 'triangle', 0.16, i * 0.13);
    }
    this.tone(1319, 1319, 0.4, 'triangle', 0.14, 0.55);
  },

  caught() {
    const notes = [392, 330, 262, 196];
    for (let i = 0; i < notes.length; i++) {
      this.tone(notes[i], notes[i] * 0.94, 0.28, 'sawtooth', 0.12, i * 0.22);
    }
  },
};
