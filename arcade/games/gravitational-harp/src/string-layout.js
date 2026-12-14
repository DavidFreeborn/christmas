import { mod, segmentGeometry } from './orbits.js';
import { midiFrequency, makeAcousticString } from './music.js';

function add(point, unit, amount) {
  return { x: point.x + unit.x * amount, y: point.y + unit.y * amount };
}

function reach(point, unit, outer) {
  const along = point.x * unit.x + point.y * unit.y;
  return -along + Math.sqrt(along ** 2 + outer ** 2 - point.x ** 2 - point.y ** 2);
}

export function chord(p, q, ring, outer) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const size = Math.hypot(dx, dy);
  const unit = { x: dx / size, y: dy / size };
  const backwards = { x: -unit.x, y: -unit.y };
  const extension = 0.085 * ring + 0.16 * size;
  return {
    a: add(p, backwards, Math.min(extension, 0.8 * reach(p, backwards, outer))),
    b: add(q, unit, Math.min(extension, 0.8 * reach(q, unit, outer))),
  };
}

export function singleCrossing(p, ring, inner, outer, midi, step) {
  const theta = Math.atan2(p.y, p.x);
  const slant = 1.15 * (mod(midi * 0.618034 + step * 0.414214, 1) - 0.5);
  const unit = { x: Math.cos(theta + slant), y: Math.sin(theta + slant) };
  const inside = Math.min(0.34 * ring, 0.73 * (ring - inner));
  const outside = Math.min(0.31 * ring, 0.8 * reach(p, unit, outer));
  return { a: add(p, unit, -inside), b: add(p, unit, outside) };
}

// The string crosses the two adjacent circles once each. Travel along
// its entire segment is radially outward, even along the anchor extensions.
export function bridge(p, q, inner, outer) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const length = Math.hypot(dx, dy);
  const unit = { x: dx / length, y: dy / length };
  const outward = p.x * unit.x + p.y * unit.y;
  if (outward < inner.radius * .09) return null;
  const before = Math.min(outward * .66, (inner.radius - inner.inner) * .72, inner.radius * .32);
  const after = Math.min((outer.outer - outer.radius) * .73, outer.radius * .28);
  return { a: add(p, unit, -before), b: add(q, unit, after) };
}

export function tuneLayout(star, planets, raw, layout, bridges = 0) {
  const largestSpan = Math.max(...raw.map(string => 2 * segmentGeometry(string).length * midiFrequency(string.midi)));
  const outerRadius = Math.max(...planets.map(planet => planet.a));
  star.metresPerUnit = Math.min(0.36 / outerRadius, 245 / largestSpan);
  const strings = raw.map(string => makeAcousticString(string, star, string.midi));
  const length = raw.reduce((sum, string) => sum + segmentGeometry(string).length, 0);
  const rings = new Set(planets.map(planet => planet.a)).size;
  return { scene: { star, planets, strings }, length, layout, rings, bridges };
}

// Edmonds' augmenting-path algorithm. Contract a blossom when an edge joins
// two outer vertices in the same alternating forest, then lift the path.
export function maximumMatching(graph) {
  const size = graph.length;
  const mate = new Int32Array(size).fill(-1);
  const parent = new Int32Array(size);
  const base = new Int32Array(size);
  const queued = new Uint8Array(size);
  const marked = new Uint8Array(size);
  const ancestors = new Uint8Array(size);

  function meet(a, b) {
    ancestors.fill(0);
    for (;;) {
      a = base[a];
      ancestors[a] = 1;
      if (mate[a] === -1) break;
      a = parent[mate[a]];
    }
    for (;;) {
      b = base[b];
      if (ancestors[b]) return b;
      b = parent[mate[b]];
    }
  }

  function markPath(v, origin, child) {
    while (base[v] !== origin) {
      marked[base[v]] = marked[base[mate[v]]] = 1;
      parent[v] = child;
      child = mate[v];
      v = parent[child];
    }
  }

  for (let root = 0; root < size; root++) {
    if (mate[root] !== -1) continue;
    parent.fill(-1);
    queued.fill(0);
    for (let i = 0; i < size; i++) base[i] = i;
    const queue = [root];
    queued[root] = 1;
    let tip = -1;
    for (let i = 0; i < queue.length && tip === -1; i++) {
      const v = queue[i];
      for (const w of graph[v]) {
        if (base[v] === base[w] || mate[v] === w) continue;
        if (w === root || (mate[w] !== -1 && parent[mate[w]] !== -1)) {
          const origin = meet(v, w);
          marked.fill(0);
          markPath(v, origin, w);
          markPath(w, origin, v);
          for (let j = 0; j < size; j++) {
            if (!marked[base[j]]) continue;
            base[j] = origin;
            if (!queued[j]) { queued[j] = 1; queue.push(j); }
          }
        } else if (parent[w] === -1) {
          parent[w] = v;
          if (mate[w] === -1) { tip = w; break; }
          queued[mate[w]] = 1;
          queue.push(mate[w]);
        }
      }
    }
    while (tip !== -1) {
      const p = parent[tip];
      const next = mate[p];
      mate[tip] = p;
      mate[p] = tip;
      tip = next;
    }
  }
  return mate;
}

