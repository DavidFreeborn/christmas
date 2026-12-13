// All sound is synthesised with the Web Audio API: no audio files.
// Music box: an original 8-bar tune over a gentle 3/4 arpeggio.

const C = [48, 52, 55], Am = [45, 48, 52], Dm = [50, 53, 57], G = [43, 47, 50];
const Em = [40, 43, 47], F = [41, 45, 48];
const CHORDS = [C, Am, Dm, G, C, Em, F, G];
const MELODY = [
  [76, 79, 84], [83, 81, 76], [77, 81, 86], [83, 79, null],
  [79, 76, 72], [71, 76, 79], [81, 77, 72], [74, null, null],
];
const ARP = [0, 1, 2, 3, 2, 1];
const EIGHTH = 0.3;

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try { this.muted = localStorage.getItem('snowglobe.muted') === '1'; } catch {}
  }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (this.ctx = new AC());

    this.out = ctx.createGain();
    this.out.gain.value = this.muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 4;
    this.out.connect(comp).connect(ctx.destination);

    this.verb = ctx.createConvolver();
    this.verb.buffer = this.impulse(3.2, 2.6);
    const verbOut = ctx.createGain(); verbOut.gain.value = 0.5;
    this.verb.connect(verbOut).connect(this.out);

    this.music = ctx.createGain(); this.music.gain.value = 0.26;
    this.music.connect(this.out);
    const mSend = ctx.createGain(); mSend.gain.value = 0.9;
    this.music.connect(mSend).connect(this.verb);

    this.sfx = ctx.createGain(); this.sfx.gain.value = 0.9;
    this.sfx.connect(this.out);
    const sSend = ctx.createGain(); sSend.gain.value = 0.25;
    this.sfx.connect(sSend).connect(this.verb);

    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.crunchGain = this.loopNoise('bandpass', 1300, 0.7);
    this.hissGain = this.loopNoise('highpass', 4200, 0.5);

    this.step = 0;
    this.nextT = ctx.currentTime + 0.4;
    setInterval(() => this.schedule(), 60);
  }

  loopNoise(type, freq, q) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(this.sfx); src.start();
    return g;
  }

  impulse(sec, decay) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  freq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  setMuted(m) {
    this.muted = m;
    try { localStorage.setItem('snowglobe.muted', m ? '1' : '0'); } catch {}
    if (this.out) this.out.gain.setTargetAtTime(m ? 0 : 0.9, this.now, 0.05);
  }

  // A music-box tine: a few sine partials, higher ones dying faster.
  bell(t, midi, vel = 0.4, dur = 1.6, dest = this.music) {
    const ctx = this.ctx, f = this.freq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(dest);
    for (const [ratio, amp] of [[1, 1], [2, 0.32], [3.01, 0.1], [5.42, 0.05]]) {
      const o = ctx.createOscillator(); o.frequency.value = f * ratio;
      const og = ctx.createGain();
      og.gain.setValueAtTime(amp, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + dur / ratio);
      o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  // Sleigh bells: short bright noise bursts with a metallic ring.
  jingle(t, n = 4, vel = 0.15, spread = 0.05) {
    const ctx = this.ctx;
    for (let k = 0; k < n; k++) {
      const tt = t + k * spread + Math.random() * 0.02;
      const src = ctx.createBufferSource(); src.buffer = this.noise;
      const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 6500 + Math.random() * 2500; hp.Q.value = 2.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, tt);
      g.gain.exponentialRampToValueAtTime(vel, tt + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.13);
      src.connect(hp).connect(g).connect(this.sfx);
      src.start(tt, Math.random() * 1.5, 0.15);
      const o = ctx.createOscillator(); o.frequency.value = 5200 + Math.random() * 1600;
      const og = ctx.createGain();
      og.gain.setValueAtTime(vel * 0.25, tt);
      og.gain.exponentialRampToValueAtTime(0.0001, tt + 0.18);
      o.connect(og).connect(this.sfx); o.start(tt); o.stop(tt + 0.2);
    }
  }

  schedule() {
    if (!this.ctx) return;
    while (this.nextT < this.ctx.currentTime + 0.25) {
      this.playStep(this.step, this.nextT);
      this.nextT += EIGHTH;
      this.step++;
    }
  }

  playStep(step, t) {
    const loop = Math.floor(step / 48);
    const bar = Math.floor(step / 6) % 8, pos = step % 6;
    const ch = CHORDS[bar];
    const tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24];
    this.bell(t, tones[ARP[pos]], pos === 0 ? 0.14 : 0.08, 1.4);
    if (pos === 0) this.bell(t, ch[0], 0.16, 2.6);
    if (pos % 2 === 0) {
      const m = MELODY[bar][pos / 2];
      // Every other loop the melody rises an octave on the last two bars.
      if (m) this.bell(t, m + (loop % 2 && bar >= 6 ? 12 : 0), 0.24, 2.0);
    }
    if (pos === 3 && bar % 2 === 1) this.jingle(t, 3, 0.03);
  }

  setCrunch(v) { if (this.crunchGain) this.crunchGain.gain.setTargetAtTime(v, this.now, 0.04); }
  setHiss(v) { if (this.hissGain) this.hissGain.gain.setTargetAtTime(v, this.now, 0.1); }

  thud(v) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.now;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * v + 0.01, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.3);
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.4 * v, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(lp).connect(ng).connect(this.sfx); src.start(t, Math.random(), 0.15);
  }

  chime() {
    if (!this.ctx) return;
    const t = this.now;
    [79, 83, 86, 91].forEach((m, i) => this.bell(t + i * 0.07, m, 0.3, 1.8, this.sfx));
    this.jingle(t, 5, 0.12);
  }

  pop() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.now;
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1300, t + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.15);
  }

  whoosh() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.now;
    const src = ctx.createBufferSource(); src.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(250, t);
    bp.frequency.exponentialRampToValueAtTime(2400, t + 0.5);
    bp.frequency.exponentialRampToValueAtTime(400, t + 1.8);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.75, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    src.connect(bp).connect(g).connect(this.sfx); src.start(t, 0, 1.95);
    this.jingle(t + 0.05, 12, 0.16, 0.07);
  }

  fanfare() {
    if (!this.ctx) return;
    const t = this.now;
    [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => this.bell(t + i * 0.12, m, 0.32, 1.6, this.sfx));
    [72, 76, 79, 84, 88, 91].forEach((m) => this.bell(t + 0.95, m, 0.2, 3.2, this.sfx));
    this.jingle(t, 16, 0.14, 0.08);
  }

  fail() {
    if (!this.ctx) return;
    const t = this.now;
    [79, 75, 72, 67].forEach((m, i) => this.bell(t + i * 0.36, m, 0.26, 2.2, this.sfx));
  }

  tick(high) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = this.now;
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = high ? 1760 : 1320;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g).connect(this.sfx); o.start(t); o.stop(t + 0.07);
  }

  click() { this.tick(true); }
}
