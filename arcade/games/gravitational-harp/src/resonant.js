import { TAU, DEG, MAX_YEAR_SECONDS, mod, radiusForPeriod } from './orbits.js';
import { MAX_PLANETS } from './music.js';
import { bridge, chord, maximumMatching, singleCrossing, tuneLayout } from './string-layout.js';

const key = (step, midi) => step * 128 + midi;
const gcd = (a, b) => b === 0 ? a : gcd(b, a % b);

function repeatingLanes(tracks, ticks, limit) {
  const remaining = tracks.map(track => ({ ...track, notes: new Map(track.notes.map(n => [key(n.step, n.midi), n])) }));
  const periods = Array.from({ length: Math.floor(ticks / 2) }, (_, i) => i + 1)
    .filter(period => ticks % period === 0 && ticks / period <= 16);
  const lanes = [];

  // Remove only exact periodic subsets. The unmatched attacks stay in their
  // original voice and still receive an orbit, including all phrase endings.
  for (let round = 0; round < limit; round++) {
    let best;
    for (const period of periods) {
      const repeats = ticks / period;
      const groups = [];
      let gain = 0;
      for (const track of remaining) {
        if (track.period < ticks) continue;
        const notes = [];
        for (const note of track.notes.values()) {
          if (note.step >= period) continue;
          let i = 1;
          while (i < repeats && track.notes.has(key(note.step + period * i, note.midi))) i++;
          if (i === repeats) notes.push(note);
        }
        if (notes.length) {
          groups.push({ track, notes });
          gain += notes.length * (repeats - 1);
        }
      }
      if (gain >= 3 && (!best || gain > best.gain)) best = { period, groups, gain };
    }
    if (!best) break;
    const { period, groups } = best;
    const notes = [];
    for (const { track, notes: atoms } of groups) {
      for (const note of atoms) {
        notes.push({ ...note, part: track });
        for (let step = note.step; step < ticks; step += period) track.notes.delete(key(step, note.midi));
      }
    }
    lanes.push({ period, notes });
  }

  for (const track of remaining) {
    const notes = [...track.notes.values()].filter(note => note.step < track.period).map(note => ({ ...note, part: track }));
    if (notes.length) lanes.push({ period: track.period, notes });
  }
  return lanes;
}

function placeRings(lanes, tick, rotation) {
  const occupied = [];
  let planetCount = 0;
  for (const lane of lanes) {
    lane.register = lane.notes.reduce((sum, note) => sum + note.midi, 0) / lane.notes.length;
  }
  lanes.sort((a, b) => a.period - b.period || a.register - b.register);
  for (const lane of lanes) {
    const count = [1, 2, 3, 4].find(n => occupied.every(period =>
      Math.max(period, n * lane.period) / Math.min(period, n * lane.period) >= 1.09));
    if (!count || planetCount + count > MAX_PLANETS) return null;
    lane.count = count;
    lane.physicalPeriod = lane.period * count;
    occupied.push(lane.physicalPeriod);
    planetCount += count;
  }
  lanes.sort((a, b) => a.physicalPeriod - b.physicalPeriod);
  const smallest = lanes[0].physicalPeriod;
  const largest = lanes.at(-1).physicalPeriod;
  const outerRadius = Math.max(1.48, .18 * (largest / smallest) ** (2 / 3));
  if (outerRadius > 5.3) return null;
  const yearSeconds = Math.min(MAX_YEAR_SECONDS, largest * tick / outerRadius ** 1.5);
  const star = { mass: 1, yearSeconds, metresPerUnit: .24 };
  const planets = [];
  for (const [index, lane] of lanes.entries()) {
    lane.index = index;
    lane.radius = radiusForPeriod(lane.physicalPeriod * tick, star);
    lane.phase = mod(72 + index * [47, 114, 0][rotation], 360);
    lane.direction = rotation === 1 || index % 2 === 0 ? 1 : -1;
    const parts = [...new Map(lane.notes.map(note => [note.part.id, note.part])).values()];
    const title = parts.length > 1 ? 'Repeating patterns' : parts[0].name;
    lane.voice = parts.length === 1 ? parts[0].id : null;
    for (let sector = 0; sector < lane.count; sector++) {
      const suffix = lane.count > 1 ? ' ' + (sector + 1) + '/' + lane.count : '';
      planets.push({
        id: 'planet-' + (planets.length + 1),
        name: title.slice(0, 64 - suffix.length) + suffix,
        kind: 'circle', tintId: parts[0].id,
        ...(lane.voice ? { voiceId: lane.voice } : {}),
        a: lane.radius, e: .32, rotation: 0, drift: .012, direction: lane.direction,
        phase: mod(lane.phase + 360 * sector / lane.count, 360),
      });
    }
  }
  for (const [index, lane] of lanes.entries()) {
    const inner = lanes[index - 1]?.radius ?? lane.radius * .17;
    const outer = lanes[index + 1]?.radius ?? lane.radius * 1.27;
    lane.inner = inner + .18 * (lane.radius - inner);
    lane.outer = outer - .18 * (outer - lane.radius);
  }
  return { star, planets };
}

function position(lane, step, sector) {
  const angle = lane.phase * DEG + TAU * (sector / lane.count + lane.direction * step / lane.physicalPeriod);
  return { x: lane.radius * Math.cos(angle), y: lane.radius * Math.sin(angle) };
}

function sameRing(a, b) {
  const { lane } = a;
  if (a.part.id !== b.part.id || a.step === b.step) return null;
  const gap = mod(b.step - a.step + lane.period / 2, lane.period) - lane.period / 2;
  if (lane.radius * Math.cos(Math.PI * gap / lane.physicalPeriod) <= lane.inner + 1e-10) return null;
  const q = position(lane, a.step + gap, a.sector);
  return chord(a.points[0], q, lane.radius, lane.outer);
}

function betweenRings(a, b) {
  if (Math.abs(a.lane.index - b.lane.index) !== 1) return null;
  if (!a.lane.voice && !b.lane.voice && a.part.id !== b.part.id) return null;
  const [inner, outer] = a.lane.index < b.lane.index ? [a, b] : [b, a];
  let best;
  let distance = Infinity;
  for (const p of inner.points) {
    for (const q of outer.points) {
      const d2 = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
      if (d2 >= distance - 1e-11) continue;
      const segment = bridge(p, q, inner.lane, outer.lane);
      if (segment) {
        best = segment;
        distance = d2;
      }
    }
  }
  return best;
}

// Aligned rings sometimes ask for the same pitch on the very same ray.
// Compare the angles as reduced fractions of a turn, not as rounded pixels.
function radialRuns(notes, laneCount) {
  const rays = new Map();
  for (const note of notes) {
    const { lane } = note;
    note.points.forEach((point, i) => {
      const turn = mod((note.sector + i) * lane.period + lane.direction * note.step, lane.physicalPeriod);
      const divisor = gcd(turn, lane.physicalPeriod);
      const ray = turn / divisor + '/' + lane.physicalPeriod / divisor;
      if (!rays.has(ray)) rays.set(ray, new Map());
      const rings = rays.get(ray);
      if (!rings.has(lane.index)) rings.set(lane.index, []);
      rings.get(lane.index).push({ note, point });
    });
  }
  const candidates = [];
  for (const rings of rays.values()) {
    if (rings.size < 3) continue;
    const mixed = new Set([...rings.values()].flat().filter(({ note }) => !note.lane.voice).map(({ note }) => note.part.id));
    for (const partId of mixed.size ? mixed : [null]) {
      let run = [];
      for (let i = 0; i <= laneCount; i++) {
        const hit = rings.get(i)?.find(({ note }) => note.lane.voice || note.part.id === partId);
        if (hit) {
          run.push(hit);
        } else {
          if (run.length >= 3) candidates.push(run);
          run = [];
        }
      }
    }
  }
  return candidates.sort((a, b) => b.length - a.length);
}

function pairedStrings(lanes, radial) {
  const byPitch = new Map();
  for (const lane of lanes) {
    for (const note of lane.notes) {
      // Rotate equivalent crossing points among planets so the strings are
      // distributed around the full circle, even for a short musical cycle.
      const sector = mod(note.step + note.midi, lane.count);
      const points = Array.from({ length: lane.count }, (_, i) => position(lane, note.step, sector + i));
      const pitch = note.part.sound + '/' + note.midi;
      if (!byPitch.has(pitch)) byPitch.set(pitch, []);
      byPitch.get(pitch).push({ ...note, lane, points, sector });
    }
  }

  const raw = [];
  let bridges = 0;
  let longest = 1;
  for (const entries of byPitch.values()) {
    const used = new Set();
    if (radial && lanes.length >= 3) {
      for (const run of radialRuns(entries, lanes.length)) {
        if (run.some(({ note }) => used.has(note))) continue;
        const first = run[0];
        const last = run.at(-1);
        const segment = bridge(first.point, last.point, first.note.lane, last.note.lane);
        const part = (run.find(({ note }) => !note.lane.voice) ?? first).note.part;
        if (!segment) continue;
        raw.push({ ...segment, id: 'string-' + (raw.length + 1), midi: first.note.midi, partId: part.id, sound: part.sound });
        run.forEach(({ note }) => used.add(note));
        bridges++;
        longest = Math.max(longest, run.length);
      }
    }
    const notes = entries.filter(note => !used.has(note));
    const edges = notes.map(() => []);
    const segments = notes.map(() => new Map());
    for (const [i, a] of notes.entries()) {
      for (let j = i + 1; j < notes.length; j++) {
        const b = notes[j];
        const segment = a.lane === b.lane ? sameRing(a, b) : betweenRings(a, b);
        if (!segment) continue;
        segments[i].set(j, segment);
        edges[i].push(j);
        edges[j].push(i);
      }
    }
    // Prefer a bridge when alternative maximum-cardinality matches exist.
    for (const [index, list] of edges.entries()) {
      list.sort((a, b) => Number(notes[a].lane === notes[index].lane) - Number(notes[b].lane === notes[index].lane));
    }
    const mate = maximumMatching(edges);
    for (const [i, note] of notes.entries()) {
      const j = mate[i];
      if (j !== -1 && j < i) continue;
      const { lane, midi } = note;
      const partner = notes[j];
      const segment = partner ? segments[i].get(j)
        : singleCrossing(note.points[0], lane.radius, lane.inner, lane.outer, midi, note.step);
      const part = partner && !partner.lane.voice ? partner.part : note.part;
      if (partner && lane !== partner.lane) {
        bridges++;
        longest = Math.max(longest, 2);
      }
      raw.push({ ...segment, id: 'string-' + (raw.length + 1), midi, partId: part.id, sound: part.sound });
    }
  }
  return { raw, bridges, longest };
}

export function resonantLayouts(tracks, ticks, tick) {
  const layouts = [];
  const seen = new Set();
  for (const limit of [3, 0]) {
    const lanes = repeatingLanes(tracks, ticks, limit);
    if (lanes.length < 2) continue;
    const signature = lanes.map(lane => lane.period + ':' + lane.notes.length).join('/');
    if (seen.has(signature)) continue;
    seen.add(signature);
    for (const rotation of [0, 1, 2]) {
      const scene = placeRings(lanes, tick, rotation);
      if (!scene) continue;
      const { raw, bridges, longest } = pairedStrings(lanes, rotation === 2);
      layouts.push({ ...tuneLayout(scene.star, scene.planets, raw, 'resonant', bridges), longest });
    }
  }
  return layouts;
}
