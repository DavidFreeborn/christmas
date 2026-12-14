export const TAU = 2 * Math.PI;
export const DEG = Math.PI / 180;
export const AU = 149_597_870_700;
export const SUN_GM = 1.3271244e20;
export const KEPLER_YEAR = TAU * Math.sqrt(AU ** 3 / SUN_GM);
export const MAX_YEAR_SECONDS = 180;
export const SPIRAL_LIMITS = Object.freeze([0.055, 8]);
const GEOMETRY_EPS = 2e-12;

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const mod = (x, m) => (x % m + m) % m;
export const wrapDegrees = x => mod(x, 360);

export function meanMotion(a, star) {
  return (TAU / star.yearSeconds) * Math.sqrt(star.mass / a ** 3);
}

export function periodAt(a, star) {
  return TAU / meanMotion(a, star);
}

export function radiusForPeriod(period, star) {
  return Math.cbrt(star.mass * (period / star.yearSeconds) ** 2);
}

// A Newton iteration inside the monotonic bracket gives a bounded solve even near periapsis.
export function eccentricAnomaly(mean, e) {
  const m = mod(mean + Math.PI, TAU) - Math.PI;
  if (e === 0 || m === 0) return m;
  let lo = -Math.PI;
  let hi = Math.PI;
  let x = m;
  for (let i = 0; i < 36; i++) {
    const f = x - e * Math.sin(x) - m;
    if (Math.abs(f) < 4e-15) return x;
    if (f > 0) hi = x;
    else lo = x;
    const next = x - f / (1 - e * Math.cos(x));
    x = next > lo && next < hi ? next : (lo + hi) / 2;
  }
  return x;
}

export function elements(planet, star) {
  const e = planet.kind === 'ellipse' ? planet.e : 0;
  const rotation = planet.kind === 'ellipse' ? wrapDegrees(planet.rotation) * DEG : 0;
  const rate = planet.kind === 'spiral' ? planet.drift : 0;
  const expiry = rate === 0 ? Infinity
    : Math.log(SPIRAL_LIMITS[rate > 0 ? 1 : 0] / planet.a) / rate;
  const motion = meanMotion(planet.a, star);
  return {
    a: planet.a, e, b: planet.a * Math.sqrt(1 - e * e),
    cos: Math.cos(rotation), sin: Math.sin(rotation),
    phase: planet.phase * DEG, omega: planet.direction * motion,
    period: TAU / motion, rate, expiry,
  };
}

export function orbitPathKey({ a, e, sin, cos }) {
  return [a, e, e ? Math.atan2(sin, cos) : 0].join('/');
}

export function ellipsePoint(el, anomaly) {
  const x = el.a * (Math.cos(anomaly) - el.e);
  const y = el.b * Math.sin(anomaly);
  return { x: x * el.cos - y * el.sin, y: x * el.sin + y * el.cos };
}

function spiralAngle(el, time) {
  const k = 1.5 * el.rate;
  return el.phase - el.omega * Math.expm1(-k * time) / k;
}

export function orbitPosition(el, time) {
  if (el.rate === 0) {
    return ellipsePoint(el, eccentricAnomaly(el.phase + el.omega * time, el.e));
  }
  const t = Math.min(time, el.expiry);
  const r = el.a * Math.exp(el.rate * t);
  const theta = spiralAngle(el, t);
  return { x: r * Math.cos(theta), y: r * Math.sin(theta) };
}

export function placePlanet(planet, star, point, time = 0) {
  const el = elements(planet, star);
  const r = Math.hypot(point.x, point.y);
  const theta = Math.atan2(point.y, point.x);
  if (planet.kind === 'ellipse') {
    const f = theta - planet.rotation * DEG;
    const a = clamp(r * (1 + el.e * Math.cos(f)) / (1 - el.e ** 2), 0.12, 6);
    const E = Math.atan2(Math.sqrt(1 - el.e ** 2) * Math.sin(f), el.e + Math.cos(f));
    const phase = E - el.e * Math.sin(E) - planet.direction * meanMotion(a, star) * time;
    return { a, phase: wrapDegrees(phase / DEG) };
  }
  const a = clamp(r * Math.exp(-el.rate * time), 0.12, 6);
  const newEl = elements({ ...planet, a, phase: 0 }, star);
  const advance = el.rate === 0 ? newEl.omega * time : spiralAngle(newEl, Math.min(time, newEl.expiry));
  return { a, phase: wrapDegrees((theta - advance) / DEG) };
}

export function segmentGeometry(string) {
  const dx = string.b.x - string.a.x;
  const dy = string.b.y - string.a.y;
  return { dx, dy, length: Math.hypot(dx, dy) };
}

function toUnitEllipse(el, point) {
  return {
    x: (point.x * el.cos + point.y * el.sin) / el.a + el.e,
    y: (-point.x * el.sin + point.y * el.cos) / el.b,
  };
}

// Transform the ellipse into a unit circle. The two roots are distances along the line.
export function ellipseCrossings(el, string) {
  const a = toUnitEllipse(el, string.a);
  const b = toUnitEllipse(el, string.b);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length === 0) return [];
  const dx = (b.x - a.x) / length;
  const dy = (b.y - a.y) / length;
  const normalDistance = -dy * a.x + dx * a.y;
  const halfChordSquared = 1 - normalDistance ** 2;
  if (halfChordSquared <= GEOMETRY_EPS) return [];
  const halfChord = Math.sqrt(halfChordSquared);
  const along = dx * a.x + dy * a.y;
  return [-halfChord, halfChord].flatMap(distance => {
    const u = (distance - along) / length;
    if (u <= GEOMETRY_EPS || u >= 1 - GEOMETRY_EPS) return [];
    const E = Math.atan2(dx * normalDistance + dy * distance, -dy * normalDistance + dx * distance);
    const mean = E - el.e * Math.sin(E);
    const phase = mod(Math.sign(el.omega) * (mean - el.phase), TAU);
    const start = Math.min(phase, TAU - phase) < GEOMETRY_EPS ? 0 : phase / Math.abs(el.omega);
    return [{ start, u }];
  });
}

function bracketRoot(fn, lo, hi, flo) {
  for (let i = 0; i < 54 && hi - lo > 1e-11; i++) {
    const mid = (lo + hi) / 2;
    const f = fn(mid);
    if (f === 0) return mid;
    if (Math.sign(f) === Math.sign(flo)) { lo = mid; flo = f; }
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// The projection on the string normal is monotonic between these turning points.
// θ - atan(κ/ω) can itself turn once, where |ω| = |κ| / √2.
function spiralTurns(el, phi, lo, hi) {
  const w = t => el.omega * Math.exp(-1.5 * el.rate * t);
  const g = t => spiralAngle(el, t) - phi - Math.atan(el.rate / w(t));
  const turningTime = Math.log(Math.abs(el.omega * Math.SQRT2 / el.rate)) / (1.5 * el.rate);
  const inRange = turningTime >= lo && turningTime <= hi;
  const flat = inRange && Math.abs(Math.sin(g(turningTime))) < 2e-13 ? turningTime : null;
  const limits = turningTime > lo && turningTime < hi ? [lo, turningTime, hi] : [lo, hi];
  const roots = [];
  for (let i = 1; i < limits.length; i++) {
    const a = limits[i - 1];
    const b = limits[i];
    const ga = g(a);
    const gb = g(b);
    for (let j = Math.ceil(Math.min(ga, gb) / Math.PI); j <= Math.floor(Math.max(ga, gb) / Math.PI); j++) {
      const base = j * Math.PI;
      const t = Math.abs(ga - base) < 1e-13 ? a : Math.abs(gb - base) < 1e-13 ? b
        : bracketRoot(x => g(x) - base, a, b, ga - base);
      // At the reversal of g, a stationary point of the projection can be
      // an inflection. Its derivative has the same sign on both sides.
      if (flat !== null && Math.abs(t - flat) < 1e-9) continue;
      if (t > lo + 1e-10 && t < hi - 1e-10 && !roots.some(x => Math.abs(x - t) < 1e-10)) roots.push(t);
    }
  }
  return { turns: roots.sort((a, b) => a - b), flat };
}

export function radialExtent(string) {
  const { dx, dy, length } = segmentGeometry(string);
  const u = length === 0 ? 0 : clamp(-(string.a.x * dx + string.a.y * dy) / length ** 2, 0, 1);
  return {
    min: Math.hypot(string.a.x + u * dx, string.a.y + u * dy),
    max: Math.max(Math.hypot(string.a.x, string.a.y), Math.hypot(string.b.x, string.b.y)),
  };
}

export function spiralCrossings(el, string, from, until, extent = radialExtent(string)) {
  const start = Math.max(0, from);
  const end = Math.min(until, el.expiry);
  if (end <= start) return [];
  const r0 = el.a * Math.exp(el.rate * start);
  const r1 = el.a * Math.exp(el.rate * end);
  if (Math.max(r0, r1) < extent.min || Math.min(r0, r1) > extent.max) return [];
  const { dx, dy, length } = segmentGeometry(string);
  if (length === 0) return [];
  const nx = -dy / length;
  const ny = dx / length;
  const phi = Math.atan2(ny, nx);
  const offset = nx * string.a.x + ny * string.a.y;
  const value = time => {
    const point = orbitPosition(el, time);
    return nx * point.x + ny * point.y - offset;
  };
  const turning = spiralTurns(el, phi, start, end);
  const turns = [start, ...turning.turns, end];
  const events = [];
  const eps = 5e-14 * Math.max(1, Math.abs(offset), el.a);
  const stationaryHit = turning.flat !== null && Math.abs(value(turning.flat)) <= eps ? turning.flat : null;
  for (let i = 1; i < turns.length; i++) {
    const lo = turns[i - 1];
    const hi = turns[i];
    const flo = value(lo);
    const fhi = value(hi);
    let time;
    if (stationaryHit !== null && stationaryHit >= lo && stationaryHit < hi) {
      time = stationaryHit;
    } else if (Math.abs(flo) <= eps && i === 1) {
      const theta = spiralAngle(el, lo) - phi;
      const derivative = el.rate * Math.cos(theta) - el.omega * Math.exp(-1.5 * el.rate * lo) * Math.sin(theta);
      if (Math.abs(derivative) > 1e-11) time = lo;
    } else if (Math.abs(flo) > eps && Math.abs(fhi) > eps && Math.sign(flo) !== Math.sign(fhi)) {
      time = bracketRoot(value, lo, hi, flo);
    }
    if (time === undefined) continue;
    const point = orbitPosition(el, time);
    const u = ((point.x - string.a.x) * dx + (point.y - string.a.y) * dy) / length ** 2;
    if (u > GEOMETRY_EPS && u < 1 - GEOMETRY_EPS) events.push({ time, u });
  }
  return events;
}

export function lowerBound(items, time) {
  let lo = 0;
  let hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (items[mid].time < time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function createCrossingIndex(scene) {
  const stable = [];
  const drifting = [];
  const orbits = scene.planets.map(planet => ({ planet, el: elements(planet, scene.star) }));
  const segments = scene.strings.map(string => ({ string, extent: radialExtent(string) }));
  for (const { planet, el } of orbits) {
    if (el.rate !== 0) {
      const min = el.rate < 0 ? SPIRAL_LIMITS[0] : el.a;
      const max = el.rate < 0 ? el.a : SPIRAL_LIMITS[1];
      const candidates = segments.filter(({ extent }) => extent.max >= min && extent.min <= max);
      const density = candidates.reduce((sum, { extent }) => {
        const closest = Math.max(min, extent.min);
        return sum + 2 * (el.a / closest) ** 1.5 / el.period;
      }, 0);
      drifting.push({ planet, el, candidates, density });
      continue;
    }
    const min = el.a * (1 - el.e) - GEOMETRY_EPS;
    const max = el.a * (1 + el.e) + GEOMETRY_EPS;
    const events = [];
    for (const { string, extent } of segments) {
      if (extent.max < min || extent.min > max) continue;
      for (const hit of ellipseCrossings(el, string)) events.push({ time: hit.start, u: hit.u, string, planet });
    }
    events.sort((a, b) => a.time - b.time);
    if (events.length) stable.push({ period: el.period, events });
  }
  const density = stable.reduce((sum, orbit) => sum + orbit.events.length / orbit.period, 0) +
    drifting.reduce((sum, orbit) => sum + orbit.density, 0);
  return { stable, drifting, orbits, density };
}

export function repeatCrossings(events, period, start, end, output) {
  if (!events.length || end <= start) return;
  const baseCycle = Math.max(0, Math.floor(start / period) - 1);
  for (let cycle = baseCycle; cycle * period < end; cycle++) {
    const offset = cycle * period;
    // Keep a guard element for cancellation error at an exact boundary.
    const first = Math.max(0, lowerBound(events, start - offset) - 1);
    for (let i = first; i < events.length; i++) {
      const event = events[i];
      const absolute = offset + event.time;
      if (absolute >= end) break;
      if (absolute >= start) output.push({ ...event, time: absolute });
    }
  }
}

export function nextStableCrossing(index, from) {
  let next = Infinity;
  for (const { period, events } of index.stable) {
    let cycle = Math.max(0, Math.floor(from / period));
    const offset = cycle * period;
    let i = Math.max(0, lowerBound(events, from - offset) - 1);
    while (i < events.length && offset + events[i].time < from) i++;
    if (i === events.length) { cycle++; i = 0; }
    next = Math.min(next, cycle * period + events[i].time);
  }
  return next;
}

export function crossingsBetween(index, start, end) {
  const output = [];
  for (const { events, period } of index.stable) repeatCrossings(events, period, start, end, output);
  for (const { planet, el, candidates } of index.drifting) {
    if (start >= el.expiry) continue;
    for (const { string, extent } of candidates) {
      for (const hit of spiralCrossings(el, string, start, end, extent)) output.push({ ...hit, string, planet });
    }
  }
  return output.sort((a, b) => a.time - b.time);
}
