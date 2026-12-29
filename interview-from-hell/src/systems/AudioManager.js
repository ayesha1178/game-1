// Procedural Web Audio sound engine — zero external MP3 dependencies
class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.ambienceStarted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(vol, enabled = true) {
    if (!this.master) return;
    this.master.gain.setTargetAtTime(enabled ? Math.max(0, Math.min(1, vol)) : 0, this.ctx.currentTime, 0.05);
  }

  startAmbience() {
    const ctx = this.ensure();
    if (!ctx || this.ambienceStarted) return;
    this.ambienceStarted = true;

    // Gentle corporate HVAC hum (low filtered brown-ish noise)
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.02 * white) / 1.02;
      last = data[i];
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 210;

    const gain = ctx.createGain();
    gain.gain.value = 0.08;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start();
  }

  playTone(freq, duration = 0.12, type = 'sine', vol = 0.18, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    }
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
  }

  playNoise(duration = 0.12, freq = 900, vol = 0.16, q = 1.2) {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * duration);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start();
  }

  footstep() {
    this.playNoise(0.06, 480 + Math.random() * 160, 0.08, 1.8);
    this.playTone(95 + Math.random() * 18, 0.055, 'triangle', 0.07, 50);
  }

  doorPush() {
    this.playTone(220, 0.14, 'triangle', 0.16, 130);
    this.playNoise(0.28, 340, 0.07, 0.9);
  }

  doorRattle() {
    this.playTone(150, 0.07, 'square', 0.1, 110);
    setTimeout(() => this.playTone(135, 0.07, 'square', 0.09, 95), 90);
  }

  glassBonk() {
    this.playTone(320, 0.18, 'sine', 0.34, 88);
    this.playTone(1220, 0.12, 'triangle', 0.14, 620);
    this.playNoise(0.14, 240, 0.25, 0.8);
  }

  paperRustle() {
    this.playNoise(0.2, 2400 + Math.random() * 400, 0.09, 2.2);
  }

  waterSplash() {
    this.playNoise(0.42, 1300, 0.22, 0.7);
    this.playTone(540, 0.18, 'sine', 0.1, 190);
  }

  waterSip() {
    this.playTone(310, 0.14, 'sine', 0.1, 460);
    setTimeout(() => this.playNoise(0.08, 1600, 0.06, 1.4), 100);
  }

  glassClink() {
    this.playTone(2480, 0.26, 'sine', 0.12, 2320);
    this.playTone(3910, 0.18, 'sine', 0.06, 3720);
  }

  chairSqueak() {
    this.playTone(620, 0.18, 'sawtooth', 0.04, 480);
  }

  handshakeClap() {
    this.playNoise(0.075, 1100, 0.15, 1.0);
    this.playTone(180, 0.08, 'triangle', 0.12, 100);
  }

  slap() {
    this.playNoise(0.09, 1750, 0.38, 0.9);
    this.playTone(240, 0.11, 'triangle', 0.22, 70);
  }

  failBoom() {
    this.playTone(110, 0.75, 'sawtooth', 0.22, 46);
    this.playTone(164.8, 0.65, 'triangle', 0.16, 103.8);
    setTimeout(() => this.playTone(98, 0.9, 'sine', 0.2, 55), 140);
  }

  successChime() {
    this.playTone(523.25, 0.28, 'sine', 0.14);
    setTimeout(() => this.playTone(659.25, 0.28, 'sine', 0.14), 110);
    setTimeout(() => this.playTone(783.99, 0.48, 'sine', 0.16), 230);
  }

  elevatorDing() {
    this.playTone(987.77, 0.55, 'sine', 0.2);
    setTimeout(() => this.playTone(1318.5, 0.9, 'sine', 0.16), 140);
  }

  uiClick() {
    this.playTone(720, 0.04, 'triangle', 0.06, 520);
  }
}

export const audio = new AudioManager();
