// EMBER DRIFT — audio: every sound is synthesized with WebAudio. No
// audio files, no network requests. Music is a slow two-oscillator drone
// with a pentatonic pluck that quickens as the wave number rises.

import { AUDIO } from './config.js';

const PLUCK_SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this._musicTimer = 0;
    this._pluckStep = 0;
    this._drone = null;
  }

  /** Create the context on the first user gesture (browsers require it). */
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = AUDIO.masterVolume;
    this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = AUDIO.musicVolume;
    this.musicGain.connect(this.master);
    this._startDrone();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : AUDIO.masterVolume;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  /** Orb pickup: pitch climbs with the chain multiplier. */
  pickup(chain) {
    const step = Math.min(chain, 12);
    const base = 520 * Math.pow(1.0595, step);
    this._tone(base, 0.12, 'sine', 0.32);
    this._tone(base * 1.5, 0.18, 'sine', 0.18, base * 2);
  }

  /** Pulse blast fired. */
  pulse() {
    this._tone(180, 0.28, 'triangle', 0.4, 52);
    this._noise(0.16, 0.2, 900);
  }

  /** Jelly destroyed by a pulse. */
  pop() {
    this._tone(340, 0.14, 'square', 0.16, 90);
    this._noise(0.1, 0.14, 2400);
  }

  /** Skiff hit: low thud plus harsh noise. */
  hit() {
    this._tone(110, 0.4, 'sawtooth', 0.42, 38);
    this._noise(0.35, 0.4, 700);
  }

  /** Wave cleared fanfare. */
  waveClear() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      window.setTimeout(() => this._tone(f, 0.22, 'triangle', 0.26), i * 90);
    });
  }

  /** Game over: a slow descending line. */
  gameOver() {
    [392.0, 329.63, 261.63, 196.0].forEach((f, i) => {
      window.setTimeout(() => this._tone(f, 0.5, 'sine', 0.3), i * 220);
    });
  }

  /** Extra life jingle. */
  extraLife() {
    [659.25, 880.0, 1318.5].forEach((f, i) => {
      window.setTimeout(() => this._tone(f, 0.16, 'sine', 0.26), i * 70);
    });
  }

  _startDrone() {
    const t = this.ctx.currentTime;
    const droneGain = this.ctx.createGain();
    droneGain.gain.value = 0.5;
    droneGain.connect(this.musicGain);
    const oscA = this.ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 55;
    const oscB = this.ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 82.41;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.18;
    lfo.connect(lfoGain);
    lfoGain.connect(droneGain.gain);
    oscA.connect(droneGain);
    oscB.connect(droneGain);
    oscA.start(t);
    oscB.start(t);
    lfo.start(t);
    this._drone = { oscA, oscB, lfo, droneGain };
  }

  /** Called every frame; schedules the next pluck note when due. */
  update(dt, wave) {
    if (!this.ctx || this.muted) return;
    this._musicTimer -= dt;
    if (this._musicTimer > 0) return;
    // Higher waves pluck faster: 0.62s down to 0.34s between notes.
    this._musicTimer = Math.max(0.34, 0.62 - wave * 0.02);
    const scale = PLUCK_SCALE;
    const idx = (this._pluckStep * 3 + Math.floor(this._pluckStep / 2)) % scale.length;
    this._pluckStep += 1;
    const freq = scale[idx];
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(t);
    osc.stop(t + 1.2);
  }
}
