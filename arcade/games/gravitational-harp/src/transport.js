import { crossingsBetween, createCrossingIndex, nextStableCrossing, lowerBound, mod } from './orbits.js';
import { eventPart, scoreCrossings } from './compiler.js';
import { stringFrequency } from './music.js';
import { RELEASE_TIME } from './audio.js';

const LOOKAHEAD = .20;
const INTERVAL = 24;

export class Transport {
  constructor(audio, onState) {
    this.audio = audio;
    this.onState = onState;
    this.rate = 1;
    this.loop = true;
    this.running = false;
    this.pending = false;
    this.version = 0;
    this.position = 0;
    this.endTime = Infinity;
    this.finished = false;
    this.recent = [];
    this.stepped = false;
  }

  setSystem(scene, score, plan, position = 0) {
    this.pause();
    this.scene = scene;
    this.plan = plan;
    this.index = plan?.crossingIndex ?? createCrossingIndex(scene);
    this.rateLimit = plan ? Infinity : 360 / Math.max(1, this.index.density);
    this.stepped = false;
    const voices = scene.voices ?? score?.parts ?? [];
    this.parts = new Map(voices.map((part, index) => [part.id, { ...part, index, count: voices.length }]));
    this.position = plan ? Math.min(position, plan.duration) : position;
    this.endTime = plan?.duration ?? Infinity;
    this.finished = Boolean(plan && this.position === this.endTime);
    this.recent = [];
    this.onState();
  }

  get playbackRate() {
    return Math.min(this.rate, this.rateLimit ?? Infinity);
  }

  get time() {
    if (!this.running) return this.position;
    const elapsed = Math.max(0, this.audio.context.currentTime - this.anchorClock);
    const absolute = this.position + elapsed * this.playbackRate;
    return this.loop ? absolute : Math.min(absolute, this.endTime);
  }

  get visibleTime() {
    if (!this.plan) return this.time;
    const time = this.time;
    if (this.finished || !this.loop && time === this.endTime) return this.plan.duration;
    const phase = mod(time, this.plan.duration);
    return this.plan.duration - phase < 1e-8 ? 0 : phase;
  }

  // The ruler wraps with the score. A planet continues around its own orbit.
  get renderTime() { return this.time; }

  cycleEnd(time) {
    const duration = this.plan?.duration;
    return duration ? (Math.floor(time / duration + 1e-9) + 1) * duration : Infinity;
  }

  crossings(from, to) {
    return this.plan ? scoreCrossings(this.plan, from, to) : crossingsBetween(this.index, from, to);
  }

  isQuiet(event) {
    return this.parts.get(eventPart(event))?.muted === true;
  }

  voice(event) {
    const { string, u } = event;
    const part = this.parts.get(eventPart(event));
    const panner = (part?.count ?? 1) > 1 ? (part.index / (part.count - 1) - .5) * .56 : 0;
    const x = string.a.x + (string.b.x - string.a.x) * u;
    return { frequency: stringFrequency(string, this.scene.star), position: u, sound: string.sound,
      strength: (part?.volume ?? .72) * (.70 + .30 * Math.sin(Math.PI * u)),
      pan: Math.tanh(.62 * x) * .48 + panner };
  }

  soundGroup(events, from, to, time, bus) {
    // Keep crowded chords below the output ceiling while preserving every pitch.
    const attenuation = Math.min(1, 4 / (to - from));
    for (let i = from; i < to; i++) {
      const voice = this.voice(events[i]);
      voice.strength *= attenuation;
      this.audio.note(voice, time, bus);
    }
  }

  beginAt(position, endTime = this.cycleEnd(position)) {
    this.audio.closeBus(this.bus);
    this.bus = this.audio.makeBus();
    this.position = position;
    this.endTime = endTime;
    this.finished = false;
    this.anchorClock = this.audio.context.currentTime + .052;
    this.cursor = position;
    this.recent = [];
  }

  async play() {
    if (this.pending || this.running) return;
    const version = ++this.version;
    this.pending = true;
    this.onState();
    try {
      await this.audio.open();
      if (version !== this.version) return;
      this.beginAt(this.finished ? 0 : this.position);
      this.running = true;
      this.timer = setInterval(() => this.pump(), INTERVAL);
      this.pump();
    } finally {
      if (version === this.version) {
        this.pending = false;
        this.onState();
      }
    }
  }

  pause({ ring = false } = {}) {
    this.version++;
    const pending = this.pending;
    this.pending = false;
    if (!this.running && !this.bus) {
      if (pending) this.onState();
      return;
    }
    this.position = this.time;
    this.finished = !this.loop && this.position === this.endTime;
    this.running = false;
    clearInterval(this.timer);
    if (ring && this.bus) {
      const bus = this.bus;
      setTimeout(() => this.audio.closeBus(bus), RELEASE_TIME);
    } else {
      this.audio.closeBus(this.bus);
    }
    this.bus = null;
    this.onState();
  }

  seek(position) {
    this.stepped = false;
    const time = Math.max(0, this.plan ? Math.min(position, this.plan.duration) : position);
    const end = this.plan?.duration ?? Infinity;
    if (this.running) this.beginAt(time === end && this.loop ? 0 : time, end);
    else {
      this.position = time;
      this.endTime = end;
      this.finished = time === end;
      this.recent = [];
    }
    this.onState();
  }

  setRate(rate) {
    const position = this.time;
    this.rate = rate;
    if (this.running) this.beginAt(position, this.endTime);
    this.onState();
  }

  setLoop(loop) {
    const position = this.time;
    this.loop = loop;
    if (this.running) this.beginAt(position);
    else if (!this.finished) this.endTime = this.cycleEnd(position);
    this.onState();
  }

  pump() {
    if (!this.running) return;
    const now = this.audio.context.currentTime;
    const time = this.time;
    if (!this.loop && time >= this.endTime) {
      this.pause({ ring: true });
      return;
    }
    const rate = this.playbackRate;
    const until = this.position + Math.max(0, now + LOOKAHEAD - this.anchorClock) * rate;
    const limit = this.loop ? until : Math.min(until, this.endTime);
    // After a stalled main thread, skip stale attacks rather than dumping them into one chord.
    const from = Math.max(this.cursor, time - .055 * rate);
    const hits = this.crossings(from, limit).filter(event => !this.isQuiet(event));
    for (let i = 0; i < hits.length;) {
      const onset = hits[i].time;
      let end = i + 1;
      while (end < hits.length && hits[end].time - onset < 1e-9) end++;
      this.soundGroup(hits, i, end, this.anchorClock + (onset - this.position) / rate, this.bus);
      i = end;
    }
    this.recent.push(...hits);
    this.cursor = Math.max(this.cursor, limit);
    this.recent.splice(0, lowerBound(this.recent, time - .68 * rate));
  }

  async step() {
    this.pause();
    if (!this.plan && !this.index.stable.length && !this.index.drifting.length) return [];
    const position = this.position;
    const from = position + (position === 0 && !this.stepped ? 0 : 1e-8);
    let hits = [];
    if (this.plan) {
      hits = this.crossings(from, this.loop ? from + this.plan.duration + .001 : this.endTime);
    } else {
      const stable = nextStableCrossing(this.index, from);
      if (this.index.drifting.length) {
        for (const span of [.2, 1, 5, 30]) {
          const end = Math.min(stable + 1e-8, from + Math.min(30, span * this.rateLimit));
          hits = this.crossings(from, end);
          if (hits.length) break;
        }
      }
      if (!hits.length && Number.isFinite(stable)) {
        hits = this.crossings(Math.max(from, stable - 1e-8), stable + 1e-8);
      }
    }
    if (!hits.length) return [];
    const next = hits[0].time;
    this.position = next;
    this.endTime = this.cycleEnd(next);
    this.finished = false;
    this.recent = [];
    this.stepped = true;
    this.onState();
    const group = hits.filter(event => Math.abs(event.time - next) < 1e-8 && !this.isQuiet(event));
    const version = this.version;
    const context = await this.audio.open();
    if (version !== this.version) return [];
    this.soundGroup(group, 0, group.length, context.currentTime + .015);
    return group;
  }
}
