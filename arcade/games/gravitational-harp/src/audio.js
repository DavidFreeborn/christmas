import { clamp } from './orbits.js';
import { frequencyMidi } from './music.js';
import { BANK_ATTACK_FRAME, BANK_ATTACK_THRESHOLD, BANK_RATE, PLUCK_BANK } from './pluck-bank.js?v=2';

const BANK_URL = './assets/pluck-bank.mp3';
export const RELEASE_TIME = 4600;

export const VOICINGS = Object.freeze({
  harp: { attack: .0048, decay: 2.46, bright: .18, exponent: .51, cutoff: 11, edge: .26, gain: .97, body: .24 },
  'music box': { attack: .0032, decay: 2.65, bright: .24, exponent: .44, cutoff: 14, edge: .34, gain: .83, body: .32 },
  felt: { attack: .008, decay: 1.62, bright: .10, exponent: .14, cutoff: 5, edge: .14, gain: .86, body: .31 },
});

function nearestAnchor(frequency, sound) {
  const midi = frequencyMidi(frequency);
  const anchors = PLUCK_BANK[sound === 'felt' ? 'harp' : sound];
  const anchor = anchors.find(([pitch], i) => i === anchors.length - 1 || midi <= (pitch + anchors[i + 1][0]) / 2);
  const rate = frequency / anchor[1];
  return rate >= .50 && rate <= 1.53 ? anchor : null;
}

export function pluckCoefficients(position, count, type, bright = false) {
  const profile = VOICINGS[type];
  const x = clamp(position, .045, .955);
  const harmonics = new Float32Array(count + 1);
  // Triangular initial displacement of a string fixed at both ends.
  // A radiation weight and the body/attack split shape the sound at the listener.
  let total = 0;
  for (let harmonic = 1; harmonic <= count; harmonic++) {
    const modes = Math.sin(Math.PI * harmonic * x) / (Math.sin(Math.PI * x) * harmonic ** 2);
    const radiation = harmonic ** (profile.exponent + (bright ? .71 : 0));
    const response = Math.exp(-(harmonic - 1) / profile.cutoff) * (bright && harmonic === 1 ? .11 : 1);
    const value = modes * radiation * response;
    harmonics[harmonic] = value;
    total += Math.abs(value);
  }
  const normal = Math.max(bright ? .52 : 1.05, total);
  for (let i = 1; i <= count; i++) harmonics[i] /= normal;
  return harmonics;
}

function roomImpulse(context) {
  const seconds = 1.46;
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  let seed = 82421;
  const rng = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const lowpass = 1 - Math.exp(-2 * Math.PI * 2950 / context.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const output = buffer.getChannelData(ch);
    let filtered = 0;
    for (let i = 0; i < output.length; i++) {
      const time = i / context.sampleRate;
      filtered += lowpass * (rng() - filtered);
      const blend = clamp((time - .014) / .050, 0, 1);
      output[i] = .036 * Math.sqrt(48000 / context.sampleRate) * filtered * Math.exp(-5.1 * time) * blend;
    }
    for (const [seconds, amplitude] of [[.022, .145], [.038, .117], [.056, .089], [.082, .060], [.116, .031]]) {
      output[Math.round((seconds + ch * .006) * context.sampleRate)] += amplitude;
    }
  }
  return buffer;
}

export class HarpAudio {
  constructor(context = null) {
    this.context = null;
    this.waves = new Map();
    this.level = .74;
    this.muted = false;
    this.active = 0;
    if (context) this.connectOutput(context);
  }

  preload() {
    if (this.bankPromise) return this.encoded;
    this.encoded ??= fetch(BANK_URL).then(response => {
      if (!response.ok) throw new Error('The pluck recordings are unavailable.');
      return response.arrayBuffer();
    }).catch(() => null);
    return this.encoded;
  }

  loadBank() {
    this.bankPromise ??= this.preload().then(async bytes => {
      if (bytes) {
        const buffer = await this.context.decodeAudioData(bytes);
        // Some decoders retain the MP3 encoder's leading padding. Locate the
        // first recorded attack against the same threshold used at build time.
        const beginning = buffer.getChannelData(0).subarray(0, Math.ceil(.10 * buffer.sampleRate));
        const attack = beginning.findIndex(sample => Math.abs(sample) > BANK_ATTACK_THRESHOLD);
        if (attack >= 0) this.bank = { buffer, offset: attack / buffer.sampleRate - BANK_ATTACK_FRAME / BANK_RATE };
      }
      return this.bank ?? null;
    }).catch(() => null).finally(() => {
      this.encoded = null;
      if (!this.bank) this.bankPromise = null;
    });
    return this.bankPromise;
  }

  connectOutput(context) {
    this.context = context;
    this.input = context.createGain();
    this.master = context.createGain();
    this.master.gain.value = this.muted ? 0 : this.level ** 1.35;
    this.reverb = context.createConvolver();
    this.reverb.normalize = false;
    this.reverb.buffer = roomImpulse(context);
    const wet = context.createGain();
    wet.gain.value = .45;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 12;
    compressor.ratio.value = 5;
    compressor.attack.value = .008;
    compressor.release.value = .23;
    // Leave normal performances linear and catch peaks during dense, loud playback.
    const ceiling = context.createWaveShaper();
    ceiling.curve = Float32Array.from({ length: 1025 }, (_, index) => {
      const sample = index / 512 - 1;
      const over = Math.max(0, Math.abs(sample) - .78);
      return sample - Math.sign(sample) * over ** 2 / .44;
    });
    ceiling.oversample = '2x';
    this.input.connect(this.master);
    this.input.connect(this.reverb).connect(wet).connect(this.master);
    this.master.connect(compressor).connect(ceiling).connect(context.destination);
  }

  async open() {
    if (!this.context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw new Error('This browser does not support Web Audio.');
      this.connectOutput(new Context({ latencyHint: 'interactive' }));
    }
    if (this.context.state !== 'running') {
      let timeout;
      try {
        await Promise.race([
          this.context.resume(),
          new Promise((_, reject) => {
            timeout = setTimeout(() => reject(new Error('Audio output did not start. Check your audio device and try Play again.')), 2600);
          }),
        ]);
      } finally {
        clearTimeout(timeout);
      }
    }
    if (!this.bank) {
      let timeout;
      try {
        await Promise.race([this.loadBank(), new Promise(resolve => { timeout = setTimeout(resolve, 1400); })]);
      } finally {
        clearTimeout(timeout);
      }
    }
    return this.context;
  }

  volume(level, muted = this.muted) {
    this.level = level;
    this.muted = muted;
    if (this.context) {
      this.master.gain.setTargetAtTime(muted ? 0 : level ** 1.35, this.context.currentTime, .014);
    }
  }

  makeBus() {
    const bus = this.context.createGain();
    bus.connect(this.input);
    return bus;
  }

  closeBus(bus) {
    if (!bus) return;
    const time = this.context.currentTime;
    bus.gain.cancelScheduledValues(time);
    bus.gain.setTargetAtTime(0, time, .005);
    // Let any short fade complete before disconnecting the scheduled notes.
    setTimeout(() => bus.disconnect(), 38);
  }

  waveform(position, harmonics, sound, bright, recorded) {
    const x = Math.round(clamp(Math.min(position, 1 - position), .045, .5) * 40) / 40;
    const key = [x, harmonics, sound, bright, recorded].join('/');
    if (this.waves.has(key)) return this.waves.get(key);
    const real = pluckCoefficients(x, harmonics, sound, bright);
    if (recorded) real[1] *= .24;
    const wave = this.context.createPeriodicWave(real, new Float32Array(real.length), { disableNormalization: true });
    this.waves.set(key, wave);
    return wave;
  }

  note({ frequency, position = .32, sound = 'harp', strength = .8, pan = 0 }, when, bus = this.input) {
    const context = this.context;
    const nyquist = context.sampleRate / 2;
    if (!(frequency >= 18 && frequency < nyquist * .88)) return false;
    const harmonics = clamp(Math.floor(nyquist * .90 / frequency), 1, 24);
    const time = Math.max(context.currentTime + .001, when);
    const profile = VOICINGS[sound];
    const loudness = clamp(strength, 1e-6, 1) * profile.gain * .25;
    const register = clamp((440 / frequency) ** .16, .65, 1.42);
    const off = profile.decay * register;
    const panNode = context.createStereoPanner ? context.createStereoPanner() : context.createGain();
    if (panNode.pan) panNode.pan.value = clamp(pan, -.78, .78);
    panNode.connect(bus);
    let voices = 0;

    const finishVoice = (source, ...nodes) => {
      voices++;
      this.active++;
      source.onended = () => {
        source.disconnect();
        for (const node of nodes) node.disconnect();
        this.active--;
        if (--voices === 0) panNode.disconnect();
      };
    };

    const anchor = this.bank && nearestAnchor(frequency, sound);
    if (anchor) {
      const [, measured, start, frames] = anchor;
      const source = context.createBufferSource();
      const tone = context.createBiquadFilter();
      const envelope = context.createGain();
      const rate = frequency / measured;
      const duration = frames / BANK_RATE / rate;
      const edge = 1 - 2 * clamp(Math.min(position, 1 - position), .045, .5);
      const brilliance = Math.sqrt(clamp(strength, 0, 1));
      source.buffer = this.bank.buffer;
      source.playbackRate.value = rate;
      tone.type = 'lowpass';
      tone.Q.value = .18;
      const focus = sound === 'felt' ? 2.2 + edge : 5 + 9 * edge + 5 * brilliance;
      const cutoff = Math.min(nyquist * .85, Math.max(sound === 'felt' ? 320 : 700, frequency * focus));
      tone.frequency.setValueAtTime(cutoff, time);
      tone.frequency.setTargetAtTime(cutoff * (sound === 'felt' ? .64 : .75), time + .012, .19);
      const gain = envelope.gain;
      const level = loudness * (sound === 'music box' ? 1.42 : 1.58);
      gain.value = level;
      if (sound === 'felt') gain.setTargetAtTime(level * .12, time + .10, .48 * register);
      source.connect(tone).connect(envelope).connect(panNode);
      source.start(time, Math.max(0, start / BANK_RATE + this.bank.offset));
      source.stop(time + duration);
      finishVoice(source, tone, envelope);
    }

    const modalVoice = (bright, end, amount) => {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      const wave = this.waveform(position, harmonics, sound, bright, Boolean(anchor));
      oscillator.setPeriodicWave(wave);
      oscillator.frequency.setValueAtTime(frequency, time);
      oscillator.connect(envelope).connect(panNode);
      const gain = envelope.gain;
      gain.setValueAtTime(.000001, time);
      gain.linearRampToValueAtTime(amount, time + profile.attack);
      if (!bright) {
        gain.exponentialRampToValueAtTime(amount * .51, time + off * .20);
        gain.exponentialRampToValueAtTime(amount * .13, time + off * .55);
      }
      gain.exponentialRampToValueAtTime(Math.min(amount * .005, .000008), time + end);
      oscillator.start(time);
      oscillator.stop(time + end + .004);
      finishVoice(oscillator, envelope);
    };

    // Preserve every fundamental under load, dropping only supplemental layers.
    if (!anchor || this.active < 180) {
      modalVoice(false, off, loudness * (anchor ? profile.body : 1 - .26 * profile.edge));
      if (!anchor && this.active < 180 && harmonics > 1) {
        modalVoice(true, profile.bright * register, loudness * profile.edge);
      }
    }
    return true;
  }

  async preview(args) {
    const context = await this.open();
    this.note(args, context.currentTime + .015);
  }
}
