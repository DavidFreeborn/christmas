import { TAU, DEG, mod, createCrossingIndex, crossingsBetween, repeatCrossings,
  radiusForPeriod, orbitPathKey } from './orbits.js';
import { loopTicks, tickSeconds, midiFrequency, stringFrequency } from './music.js';
import { maximumMatching, chord, singleCrossing, tuneLayout } from './string-layout.js';
import { resonantLayouts } from './resonant.js';

const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);
const lcm = (a, b) => a * b / gcd(a, b);
const noteKey = (step, midi) => step * 128 + midi;

function primitivePeriod(notes, ticks) {
  const occupied = new Set(notes.map(note => noteKey(note.step, note.midi)));
  const xi = ticks / gcd(ticks, notes.length);
  for (let span = xi; span < ticks; span += xi) {
    if (ticks % span === 0 && notes.every(note => occupied.has(noteKey((note.step + span) % ticks, note.midi)))) return span;
  }
  return ticks;
}

export { maximumMatching };

function partitions(items) {
  const result = [];
  function place(index, groups) {
    if (index === items.length) {
      result.push(groups.map(group => [...group]));
      return;
    }
    for (const group of groups.slice()) {
      group.push(items[index]);
      place(index + 1, groups);
      group.pop();
    }
    groups.push([items[index]]);
    place(index + 1, groups);
    groups.pop();
  }
  place(0, []);
  return result;
}

function groupByPeriod(groups) {
  const periods = new Map();
  for (const tracks of groups) {
    const span = tracks.reduce((acc, t) => lcm(acc, t.period), 1);
    periods.set(span, [...periods.get(span) ?? [], ...tracks]);
  }
  return [...periods].sort(([a], [b]) => a - b);
}

function canonShifts(tracks) {
  if (tracks.length < 2) return null;
  const [lead] = tracks;
  const span = lead.period;
  const base = lead.notes.filter(note => note.step < span);
  const used = new Set([0]);
  const shifts = [0];
  for (const track of tracks.slice(1)) {
    if (track.period !== span || track.sound !== lead.sound || track.notes.length !== lead.notes.length) return null;
    const target = track.notes.filter(note => note.step < span);
    const keys = new Set(target.map(note => noteKey(note.step, note.midi)));
    const shift = target.filter(note => note.midi === base[0].midi)
      .map(note => mod(note.step - base[0].step, span))
      .find(offset => !used.has(offset) && base.every(note => keys.has(noteKey((note.step + offset) % span, note.midi))));
    if (shift === undefined) return null;
    shifts.push(shift);
    used.add(shift);
  }
  return shifts;
}

function makeLayout(groups, tick, canon = null) {
  const maxSpan = groups.at(-1)[0];
  const minSpan = groups[0][0];
  const outerRadius = Math.max(1.48, 0.16 * (maxSpan / minSpan) ** (2 / 3));
  if (outerRadius > 5.3) return null;
  const star = { mass: 1, yearSeconds: maxSpan * tick / outerRadius ** 1.5, metresPerUnit: 0.24 };
  const radii = groups.map(([span]) => radiusForPeriod(span * tick, star));
  const planets = [];
  const raw = [];
  groups.forEach(([span, tracks], i) => {
    const ring = radii[i];
    const inner = i === 0 ? ring * 0.17 : radii[i - 1] + .18 * (ring - radii[i - 1]);
    const outer = i === radii.length - 1 ? ring * 1.25 : radii[i + 1] - .18 * (radii[i + 1] - ring);
    const phase = 68 + (radii.length - 1 - i) * 44;
    const direction = (radii.length - 1 - i) % 2 ? -1 : 1;
    const carrier = { id: 'planet-' + (i + 1), name: radii.length === 1 ? 'Carrier' : tracks.map(t => t.name).join(' / ').slice(0, 64),
      kind: 'circle', tintId: tracks[0].id, a: ring, e: 0.32, rotation: 0, phase, direction, drift: .012 };
    planets.push(canon ? { ...carrier, name: canon.tracks[0].name, voiceId: canon.tracks[0].id } : carrier);
    if (canon) {
      canon.tracks.slice(1).forEach((track, j) => {
        planets.push({ ...carrier, id: 'planet-' + (j + 2), name: track.name,
          phase: mod(phase - direction * 360 * canon.shifts[j + 1] / span, 360), voiceId: track.id });
      });
    }
    const position = step => {
      const angle = phase * DEG + direction * TAU * step / span;
      return { x: ring * Math.cos(angle), y: ring * Math.sin(angle) };
    };
    const maxGap = 2 * Math.acos(inner / ring) / TAU * span - 1e-9;

    for (const track of tracks) {
      const pitches = new Map();
      for (const { step, midi } of track.notes) {
        if (step >= span) continue;
        if (!pitches.has(midi)) pitches.set(midi, []);
        pitches.get(midi).push(step);
      }
      for (const [midi, steps] of pitches) {
        const gap = (a, b) => Math.min(Math.abs(a - b), span - Math.abs(a - b));
        const graph = steps.map((step, a) => steps.map((_, b) => b)
          .filter(b => a !== b && gap(step, steps[b]) <= maxGap)
          .sort((b, c) => gap(step, steps[b]) - gap(step, steps[c]) || b - c));
        const mate = maximumMatching(graph);
        for (let j = 0; j < steps.length; j++) {
          if (mate[j] !== -1 && mate[j] < j) continue;
          const p = position(steps[j]);
          const anchors = mate[j] === -1 ? singleCrossing(p, ring, inner, outer, midi, steps[j])
            : chord(p, position(steps[mate[j]]), ring, outer);
          raw.push({ ...anchors, id: 'string-' + (raw.length + 1), midi, partId: track.id, sound: track.sound });
        }
      }
    }
  });
  return tuneLayout(star, planets, raw, canon ? 'canon' : planets.length > 1 ? 'layers' : 'single');
}

export const eventPart = event => event.planet.voiceId || event.string.partId;

const compareKey = (a, b) => a < b ? -1 : a > b ? 1 : 0;

// A score can loop when indistinguishable planets exchange positions.
// The inverse permutation identifies who makes each crossing on later laps.
function closingCycles(index, duration, tolerance) {
  if (index.drifting.length) return null;
  const groups = new Map();
  for (const { el, planet } of index.orbits) {
    const advance = el.omega * duration;
    const epsilon = Math.min(6e-9, Math.abs(el.omega) * tolerance);
    if (Math.abs(mod(advance + Math.PI, TAU) - Math.PI) <= epsilon) continue;
    const rotation = Math.atan2(el.sin, el.cos);
    const phase = mod(el.phase + (el.e === 0 ? rotation : 0), TAU);
    const key = JSON.stringify([orbitPathKey(el), Math.sign(el.omega), planet.voiceId, planet.tintId]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ phase, shifted: mod(phase + advance, TAU), planet, epsilon });
  }
  const prior = new Map();
  for (const group of groups.values()) {
    const starts = [...group].sort((a, b) => a.phase - b.phase);
    const advanced = [...group].sort((a, b) => a.shifted - b.shifted);
    const offset = starts.findIndex((_, shift) => advanced.every(({ shifted, epsilon }, i) => {
      const phase = starts[(i + shift) % starts.length].phase;
      return Math.abs(mod(shifted - phase + Math.PI, TAU) - Math.PI) <= epsilon;
    }));
    if (offset < 0) return null;
    advanced.forEach(({ planet }, i) => prior.set(starts[(i + offset) % starts.length].planet.id, planet));
  }
  const cycles = new Map();
  for (const id of prior.keys()) {
    const cycle = [];
    let planet = prior.get(id);
    while (planet.id !== id) {
      cycle.push(planet);
      planet = prior.get(planet.id);
    }
    cycles.set(id, [planet, ...cycle]);
  }
  return cycles;
}

export function verifyScore(scene, score, crossingIndex = createCrossingIndex(scene)) {
  const tick = tickSeconds(score);
  const ticks = loopTicks(score);
  const duration = ticks * tick;
  const tolerance = Math.min(1e-7, tick / 10000);
  const tracks = new Map(score.parts.filter(p => !p.muted && p.notes.length).map(part => [part.id, part]));
  if (scene.strings.some(string => !tracks.has(string.partId))) return null;
  const expected = [...tracks.values()].flatMap(p => p.notes.map(note => ({ ...note, partId: p.id })));
  const sort = (a, b) => a.step - b.step || a.midi - b.midi || compareKey(a.partId, b.partId);
  const planetCycles = closingCycles(crossingIndex, duration, tolerance);
  if (!planetCycles) return null;
  const end = 2 * duration - tolerance;
  // Bound enumeration for imports with short periods and dense crossings.
  let count = 0;
  for (const { period, events } of crossingIndex.stable) {
    for (const event of events) count += Math.max(0, Math.ceil((end - event.time) / period));
    if (count > expected.length * 2) return null;
  }
  const actual = crossingsBetween(crossingIndex, 0, end);
  const observed = [];
  let maxTimeError = 0;
  for (const event of actual) {
    const step = Math.round(event.time / tick);
    const error = Math.abs(event.time - step * tick);
    const frequency = stringFrequency(event.string, scene.star);
    const cents = 1200 * Math.log2(frequency / midiFrequency(event.string.midi));
    const partId = eventPart(event);
    if (error > tolerance || Math.abs(cents) > 1e-7 || tracks.get(partId)?.sound !== event.string.sound) return null;
    maxTimeError = Math.max(maxTimeError, error);
    observed.push({ step, midi: event.string.midi, partId, event });
  }
  const doubled = [...expected, ...expected.map(note => ({ ...note, step: note.step + ticks }))].sort(sort);
  observed.sort(sort);
  if (observed.length !== doubled.length || observed.some((hit, i) => {
    const target = doubled[i];
    return hit.step !== target.step || hit.midi !== target.midi || hit.partId !== target.partId;
  })) return null;
  const events = observed.filter(hit => hit.step < ticks).map(({ event, step }) => ({ ...event, time: step * tick }));
  const paths = new Map(crossingIndex.orbits.map(({ planet, el }) => [planet.id, orbitPathKey(el)]));
  const firstPathByString = new Map();
  const sharedStrings = new Set();
  for (const { string, planet } of events) {
    const path = paths.get(planet.id);
    if (!firstPathByString.has(string.id)) firstPathByString.set(string.id, path);
    else if (firstPathByString.get(string.id) !== path) sharedStrings.add(string.id);
  }
  return { duration, maxTimeError, planetCycles, events, sharedStrings, crossingIndex };
}

export function compileScore(score) {
  const ticks = loopTicks(score);
  const tick = tickSeconds(score);
  const tracks = score.parts.filter(part => !part.muted && part.notes.length)
    .map(part => ({ ...part, period: primitivePeriod(part.notes, ticks) }));
  if (!tracks.length) throw new Error('Add at least one unmuted note to build orbits.');
  const candidates = [];
  const seen = new Set();
  const choices = score.layout === 'single' ? [tracks.length ? [tracks] : []]
    : score.layout === 'layers' ? [tracks.map(track => [track]), [tracks]]
    : partitions(tracks);
  for (const group of choices) {
    const periods = groupByPeriod(group);
    const signature = periods.map(([, parts]) => parts.map(t => t.id).sort().join(',')).join('|');
    if (seen.has(signature)) continue;
    seen.add(signature);
    const candidate = makeLayout(periods, tick);
    if (candidate) candidates.push(candidate);
  }
  const shifts = score.layout === 'auto' ? canonShifts(tracks) : null;
  if (shifts) {
    const canon = makeLayout([[tracks[0].period, [tracks[0]]]], tick, { tracks, shifts });
    if (canon) candidates.push(canon);
  }
  const baseline = Math.min(...candidates.map(candidate => candidate.scene.strings.length));
  if (score.layout !== 'single') candidates.push(...resonantLayouts(tracks, ticks, tick));
  const fewest = Math.min(...candidates.map(candidate => candidate.scene.strings.length));
  const preferCanon = candidate => candidate.layout === 'canon' && candidate.scene.strings.length <= fewest + 1;
  const preferLayers = candidate => candidate.rings > 1
    && candidate.scene.strings.length <= baseline + Math.max(1, Math.floor(baseline * .10));
  const cost = candidate => candidate.scene.strings.length + .5 * candidate.scene.planets.length;
  candidates.sort((a, b) => {
    if (score.layout === 'layers' && a.rings !== b.rings) return b.rings - a.rings;
    if (preferCanon(a) !== preferCanon(b)) return Number(preferCanon(b)) - Number(preferCanon(a));
    if (preferLayers(a) !== preferLayers(b)) return Number(preferLayers(b)) - Number(preferLayers(a));
    return cost(a) - cost(b) || (b.longest ?? 1) - (a.longest ?? 1) || b.bridges - a.bridges || a.length - b.length;
  });
  for (const candidate of candidates) {
    const verification = verifyScore(candidate.scene, score);
    if (verification) {
      candidate.scene.voices = score.parts.map(({ id, name, volume, muted }) => ({ id, name, volume, muted }));
      return { ...candidate, ...verification };
    }
  }
  throw new Error('A verified layout could not be built for this score.');
}

export function scoreCrossings(plan, start, end) {
  const output = [];
  repeatCrossings(plan.events, plan.duration, start, end, output);
  if (plan.planetCycles?.size) {
    for (const event of output) {
      const cycle = plan.planetCycles.get(event.planet.id);
      if (cycle) {
        const lap = Math.floor(event.time / plan.duration + 1e-9);
        event.planet = cycle[lap % cycle.length];
      }
    }
  }
  return output;
}
