import * as THREE from 'three';

// ---------- noise & random ----------
export function makeNoise(seed = 1) {
  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, y) => {
    let amp = 0.5, f = 1, sum = 0, norm = 0;
    for (let o = 0; o < 4; o++) { sum += amp * vnoise(x * f, y * f); norm += amp; amp *= 0.5; f *= 2.03; }
    return sum / norm;
  };
}

export function rng(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- materials ----------
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
export const mats = {
  snow: std(0xf3f7ff, { roughness: 0.7, emissive: 0x0b1222 }),
  leaf: std(0x1d4c34), leafDark: std(0x15402b), trunk: std(0x5b3a26),
  roof: std(0x4b2a25), stone: std(0x7d828c), iron: std(0x22252e, { roughness: 0.45, metalness: 0.6 }),
  door: std(0x3a2216), log: std(0x6e4a30), wreath: std(0x1f5a32), bow: std(0xc0262e),
  window: new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffb54a, emissiveIntensity: 3.2 }),
  glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.3) }),
  gold: std(0xd9b25c, { metalness: 1, roughness: 0.3 }),
  coal: std(0x111114, { roughness: 0.4 }), carrot: std(0xff7a1f, { roughness: 0.6 }),
  scarf: std(0xc2333b), hat: std(0x17171c, { roughness: 0.55 }), hatBand: std(0xb0262e),
  stick: std(0x4a3020),
  ice: new THREE.MeshStandardMaterial({ color: 0x9fd0f0, roughness: 0.05, metalness: 0.3, emissive: 0x0b2238 }),
};
const WALLS = [0xb04f3c, 0xdccaa2, 0x4d7096, 0x7b9566, 0xc9874a].map((c) => std(c));

function mesh(geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  return m;
}
// Local (lx, lz) offset rotated by a group's rotation.y, as world coordinates.
function rotPt(x, z, rot, lx, lz) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return { x: x + lx * c + lz * s, z: z - lx * s + lz * c };
}
function roofGeo(w, d, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

// ---------- builders ----------
export function house(x, z, rot = 0, o = {}) {
  const w = o.w ?? 1.4, d = o.d ?? 1.1, h = o.h ?? 1.0, rh = o.roofH ?? 0.7;
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(w, h, d), o.mat ?? WALLS[o.c ?? 0], 0, h / 2, 0));
  g.add(mesh(roofGeo(w + 0.28, d + 0.24, rh), mats.roof, 0, h, 0));
  g.add(mesh(roofGeo(w + 0.36, d + 0.08, rh + 0.06), mats.snow, 0, h + 0.07, 0));
  g.add(mesh(new THREE.BoxGeometry(0.22, 0.55, 0.22), mats.stone, w * 0.22, h + rh * 0.75, -d * 0.15));
  g.add(mesh(new THREE.BoxGeometry(0.28, 0.07, 0.28), mats.snow, w * 0.22, h + rh * 0.75 + 0.3, -d * 0.15));
  const win = new THREE.PlaneGeometry(0.24, 0.28);
  for (const sx of [-1, 1]) g.add(mesh(win, mats.window, sx * w * 0.28, h * 0.58, d / 2 + 0.006, false));
  g.add(mesh(new THREE.PlaneGeometry(0.28, 0.48), mats.door, 0, 0.24, d / 2 + 0.006, false));
  const wreath = mesh(new THREE.TorusGeometry(0.075, 0.025, 6, 14), mats.wreath, 0, 0.36, d / 2 + 0.03, false);
  g.add(wreath, mesh(new THREE.SphereGeometry(0.03, 6, 5), mats.bow, 0, 0.29, d / 2 + 0.05, false));
  for (const sx of [-1, 1]) {
    const m = mesh(win, mats.window, sx * (w / 2 + 0.006), h * 0.58, 0, false);
    m.rotation.y = sx * Math.PI / 2; g.add(m);
  }
  const back = mesh(win, mats.window, 0, h * 0.58, -d / 2 - 0.006, false);
  back.rotation.y = Math.PI; g.add(back);
  g.position.set(x, 0, z); g.rotation.y = rot;
  return { obj: g, colliders: [{ x, z, r: Math.max(w, d) * 0.62 }] };
}

export function cabin(x, z, rot) {
  return house(x, z, rot, { mat: mats.log, w: 1.3, d: 1.0, h: 0.9, roofH: 0.62 });
}

export function church(x, z, rot = 0) {
  const g = new THREE.Group();
  const w = 1.3, h = 1.4, d = 1.9, tz = d / 2 - 0.1;
  g.add(mesh(new THREE.BoxGeometry(w, h, d), WALLS[1], 0, h / 2, 0));
  g.add(mesh(roofGeo(w + 0.28, d + 0.2, 0.8), mats.roof, 0, h, 0));
  g.add(mesh(roofGeo(w + 0.36, d + 0.04, 0.86), mats.snow, 0, h + 0.07, 0));
  g.add(mesh(new THREE.BoxGeometry(0.72, 2.3, 0.72), WALLS[1], 0, 1.15, tz));
  const spire = mesh(new THREE.ConeGeometry(0.58, 1.3, 4), mats.roof, 0, 2.95, tz);
  spire.rotation.y = Math.PI / 4; g.add(spire);
  const spireSnow = mesh(new THREE.ConeGeometry(0.3, 0.6, 4), mats.snow, 0, 3.32, tz);
  spireSnow.rotation.y = Math.PI / 4; g.add(spireSnow);
  const star = mesh(new THREE.OctahedronGeometry(0.1), mats.glow, 0, 3.72, tz, false);
  g.add(star);
  g.add(mesh(new THREE.CircleGeometry(0.16, 24), mats.window, 0, 1.75, tz + 0.362, false));
  g.add(mesh(new THREE.PlaneGeometry(0.34, 0.6), mats.door, 0, 0.3, tz + 0.362, false));
  const tall = new THREE.PlaneGeometry(0.18, 0.5);
  for (const sx of [-1, 1]) for (const lz of [-0.55, 0.05]) {
    const m = mesh(tall, mats.window, sx * (w / 2 + 0.006), 0.85, lz, false);
    m.rotation.y = sx * Math.PI / 2; g.add(m);
  }
  g.position.set(x, 0, z); g.rotation.y = rot;
  const a = rotPt(x, z, rot, 0, 0.5), b = rotPt(x, z, rot, 0, -0.5);
  return { obj: g, colliders: [{ ...a, r: 0.85 }, { ...b, r: 0.85 }] };
}

export function pine(x, z, s = 1, spin = 0) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 0.4 * s, 7), mats.trunk, 0, 0.2 * s, 0));
  [[0.78, 0.95, 0.3], [0.6, 0.85, 0.78], [0.4, 0.75, 1.22]].forEach(([r, h, y], k) => {
    r *= s; h *= s; y *= s;
    g.add(mesh(new THREE.ConeGeometry(r, h, 10), k % 2 ? mats.leafDark : mats.leaf, 0, y + h / 2, 0));
    g.add(mesh(new THREE.ConeGeometry(r * 0.58, h * 0.5, 10), mats.snow, 0, y + h * 0.75 + 0.015, 0));
  });
  g.position.set(x, 0, z); g.rotation.y = spin;
  return { obj: g, colliders: [{ x, z, r: 0.55 * s }] };
}

export function xmasTree(x, z, s = 1.3) {
  const t = pine(x, z, s);
  const g = t.obj;
  const cols = [new THREE.Color(6, 0.7, 0.5), new THREE.Color(6, 4, 0.8), new THREE.Color(0.7, 2.2, 6), new THREE.Color(0.8, 5, 1.6)];
  const bm = cols.map((c) => new THREE.MeshBasicMaterial({ color: c.clone() }));
  const bg = new THREE.SphereGeometry(0.045 * s, 8, 6);
  const n = 34;
  for (let k = 0; k < n; k++) {
    const f = k / n;
    const y = 0.42 + f * 1.42;
    const frac = (y - 0.3) / 1.67;
    const rad = (0.78 * (1 - frac) + 0.03) * s;
    const a = k * 2.39996;
    g.add(mesh(bg, bm[k % 4], Math.cos(a) * rad, y * s, Math.sin(a) * rad, false));
  }
  const star = mesh(new THREE.OctahedronGeometry(0.14 * s), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.6, 1.3) }), 0, 2.03 * s, 0, false);
  g.add(star);
  return {
    ...t,
    colliders: [{ x, z, r: 0.62 * s }],
    update(time) {
      bm.forEach((m, i) => m.color.copy(cols[i]).multiplyScalar(0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * 2.2 + i * 1.9))));
      star.rotation.y = time * 0.8;
    },
  };
}

export function lamp(x, z) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.055, 1.45, 8), mats.iron, 0, 0.725, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.06, 8), mats.iron, 0, 1.47, 0));
  g.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), mats.glow, 0, 1.58, 0, false));
  g.add(mesh(new THREE.ConeGeometry(0.17, 0.14, 8), mats.iron, 0, 1.74, 0));
  g.add(mesh(new THREE.ConeGeometry(0.15, 0.07, 8), mats.snow, 0, 1.8, 0));
  const L = new THREE.PointLight(0xffb36b, 6, 5.5, 2);
  L.position.set(0, 1.55, 0); g.add(L);
  g.position.set(x, 0, z);
  return { obj: g, colliders: [{ x, z, r: 0.13 }] };
}

export function bonfire(x, z) {
  const g = new THREE.Group();
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    const st = mesh(new THREE.DodecahedronGeometry(0.13, 0), mats.stone, Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5);
    st.rotation.set(k, k * 2, 0); g.add(st);
  }
  for (let k = 0; k < 3; k++) {
    const lg = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 7), mats.log, 0, 0.16, 0);
    lg.rotation.set(0, (k * Math.PI * 2) / 3, Math.PI / 2 - 0.3); g.add(lg);
  }
  const flames = [[0.32, 0.9, [6, 1.5, 0.3]], [0.22, 0.75, [7, 3, 0.6]], [0.12, 0.5, [8, 6, 2]]].map(([r, h, c]) => {
    const m = new THREE.Mesh(
      new THREE.ConeGeometry(r, h, 9, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    m.position.y = 0.15 + h / 2;
    g.add(m);
    return m;
  });
  const light = new THREE.PointLight(0xff8a3c, 10, 9, 2);
  light.position.y = 0.8; g.add(light);

  const EM = 40, ePos = new Float32Array(EM * 3), eVel = new Float32Array(EM);
  const resetEmber = (i) => {
    ePos[i * 3] = (Math.random() - 0.5) * 0.5; ePos[i * 3 + 1] = 0.2 + Math.random() * 0.3; ePos[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    eVel[i] = 0.6 + Math.random() * 1.2;
  };
  for (let i = 0; i < EM; i++) { resetEmber(i); ePos[i * 3 + 1] += Math.random() * 2; }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  const embers = new THREE.Points(eGeo, new THREE.PointsMaterial({ size: 0.06, color: new THREE.Color(6, 2.2, 0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(embers);

  g.position.set(x, 0, z);
  return {
    obj: g,
    colliders: [{ x, z, r: 0.62 }],
    melt: { x, z, r: 2.1 },
    update(t, dt) {
      flames.forEach((f, i) => {
        const k = 1 + 0.22 * Math.sin(t * 11 + i * 1.7) + 0.12 * Math.sin(t * 23 + i);
        f.scale.set(1 + 0.1 * Math.sin(t * 9 + i), k, 1 + 0.1 * Math.cos(t * 8 + i));
        f.rotation.y = t * (1 + i * 0.5);
      });
      light.intensity = 9 + 2.5 * Math.sin(t * 13) + 1.5 * Math.sin(t * 29);
      for (let i = 0; i < EM; i++) {
        ePos[i * 3 + 1] += eVel[i] * dt;
        ePos[i * 3] += Math.sin(t * 3 + i) * 0.2 * dt;
        if (ePos[i * 3 + 1] > 2.6) resetEmber(i);
      }
      eGeo.attributes.position.needsUpdate = true;
    },
  };
}

export function pond(x, z, r) {
  const g = new THREE.Group();
  const ice = mesh(new THREE.CircleGeometry(r, 56), mats.ice, 0, 0.11, 0, false);
  ice.rotation.x = -Math.PI / 2; ice.receiveShadow = true; g.add(ice);
  const rim = mesh(new THREE.TorusGeometry(r + 0.04, 0.13, 8, 72), mats.snow, 0, 0.1, 0, false);
  rim.rotation.x = Math.PI / 2; rim.scale.z = 0.45; rim.receiveShadow = true; g.add(rim);
  // Skate marks: faint arcs scratched into the ice.
  const markMat = new THREE.MeshBasicMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.25, depthWrite: false });
  for (let k = 0; k < 5; k++) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.5 + k * 0.32, 0.515 + k * 0.32, 48, 1, k, 2 + k * 0.4), markMat);
    arc.rotation.x = -Math.PI / 2; arc.position.set((k - 2) * 0.2, 0.115, (k % 2) * 0.25 - 0.1); g.add(arc);
  }
  g.position.set(x, 0, z);
  return { obj: g, colliders: [], ice: { x, z, r } };
}

// ---------- levels ----------
export const LEVELS = [
  {
    name: 'Village Green',
    blurb: 'A quiet square with plenty of snow.',
    time: 90, seed: 3, spawn: [0, 4.7], spot: [0, -0.5], ground: [46, 58, 52],
    snow: (x, z, n) => 0.72 + 0.28 * n(x * 0.55 + 10, z * 0.55),
    items: [
      // Buildings sit around the rim so the middle is open for rolling.
      ['church', 0, -4.8, 0],
      ['house', -4.3, -3.0, 0.6, { c: 0 }], ['house', 4.3, -3.0, -0.6, { c: 2 }],
      ['house', -5.2, 1.6, 1.25, { c: 3 }], ['house', 5.2, 1.6, -1.25, { c: 4 }],
      ['xmas', 3.3, 4.2], ['pine', -3.4, 4.4, 0.9],
      ['lamp', -2.6, -4.6], ['lamp', 2.6, -4.6],
    ],
  },
  {
    name: 'Frozen Pond',
    blurb: 'The ice is fast and slippery, and there’s no snow on it.',
    time: 100, seed: 7, spawn: [0, 5.0], spot: [0, -4.2], ground: [40, 52, 70],
    snow: (x, z, n) => 0.55 + 0.45 * n(x * 0.7, z * 0.7),
    items: [
      ['pond', 0, 0.4, 2.4],
      ['cabin', -4.3, -2.3, 0.9], ['house', 4.3, -2.5, -0.8, { c: 1 }],
      ['pine', -5.3, 0.9, 0.9], ['pine', 5.3, 1.0, 0.9], ['pine', -3.7, 4.0, 0.8], ['pine', 3.8, 4.0, 0.85],
      ['pine', -2.1, -5.3, 0.7], ['pine', 2.2, -5.3, 0.7],
      ['lamp', -2.9, -1.7], ['lamp', 2.9, -1.7],
    ],
  },
  {
    name: 'Pine Wood',
    blurb: 'Snow lies in patches. Keep clear of the fire, and shake for more.',
    time: 120, seed: 11, spawn: [-4.2, 3.4], spot: [3.6, -3.1], ground: [52, 44, 38],
    snow: (x, z, n) => smoothstep(0.36, 0.54, n(x * 0.45 + 3, z * 0.45)) * 0.95,
    items: [
      ['bonfire', 0, 0.2], ['cabin', -3.5, -3.6, 0.6],
      ['pine', -1.6, 4.7, 0.9], ['pine', 3.9, 3.3, 0.95], ['pine', 5.5, 0.3, 0.85],
      ['pine', -5.5, 0.0, 0.85], ['pine', -5.0, -2.1, 0.8], ['pine', 1.5, -5.3, 0.8],
    ],
  },
];

const BUILDERS = { house, cabin, church, pine, xmas: xmasTree, lamp, bonfire, pond };

export function buildLevel(level, group) {
  const out = { colliders: [], updaters: [], ices: [], melts: [] };
  level.items.forEach(([type, x, z, a, b], i) => {
    let r;
    if (type === 'house') r = house(x, z, a, b);
    else if (type === 'pine') r = pine(x, z, a, i * 2.4);
    else if (type === 'pond') r = pond(x, z, a);
    else r = BUILDERS[type](x, z, a);
    group.add(r.obj);
    out.colliders.push(...r.colliders);
    if (r.update) out.updaters.push(r.update);
    if (r.ice) out.ices.push(r.ice);
    if (r.melt) out.melts.push(r.melt);
  });
  out.noSnow = (x, z) => {
    for (const c of out.ices) if (Math.hypot(x - c.x, z - c.z) < c.r + 0.2) return true;
    for (const m of out.melts) if (Math.hypot(x - m.x, z - m.z) < 1.3) return true;
    return false;
  };
  return out;
}

// ---------- snowman decorations ----------
export function decorateSnowman(group, c1, c2, r1, r2) {
  const parts = [];
  const add = (m) => { group.add(m); parts.push(m); return m; };
  const hat = new THREE.Group();
  hat.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 28), mats.hat));
  hat.add(mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.44, 28), mats.hat, 0, 0.24, 0));
  hat.add(mesh(new THREE.CylinderGeometry(0.275, 0.285, 0.09, 28), mats.hatBand, 0, 0.07, 0));
  hat.position.set(0, c2 + r2 * 0.82, 0); hat.rotation.z = 0.14; add(hat);
  for (const sx of [-1, 1]) add(mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.coal, sx * 0.15, c2 + 0.1, r2 * 0.9));
  const nose = mesh(new THREE.ConeGeometry(0.06, 0.36, 12), mats.carrot, 0, c2 - 0.03, r2 + 0.14);
  nose.rotation.x = Math.PI / 2; add(nose);
  for (let k = 0; k < 5; k++) {
    const a = -0.5 + (k / 4) * 1.0;
    add(mesh(new THREE.SphereGeometry(0.025, 6, 5), mats.coal, Math.sin(a) * 0.2, c2 - 0.2 + Math.cos(a) * 0.04 - 0.04, r2 * 0.86));
  }
  for (const dy of [0.28, 0, -0.28]) {
    add(mesh(new THREE.SphereGeometry(0.05, 10, 8), mats.coal, 0, c1 + dy, Math.sqrt(Math.max(0, r1 * r1 - dy * dy)) - 0.01));
  }
  const scarf = mesh(new THREE.TorusGeometry(r2 * 0.82, 0.09, 10, 28), mats.scarf, 0, c2 - r2 * 0.72, 0);
  scarf.rotation.x = Math.PI / 2; add(scarf);
  const tail = mesh(new THREE.BoxGeometry(0.16, 0.42, 0.06), mats.scarf, 0.22, c2 - r2 * 0.72 - 0.2, r2 * 0.75);
  tail.rotation.z = 0.25; add(tail);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.add(mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.0, 6), mats.stick, 0, 0.5, 0));
    const twig = mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.3, 5), mats.stick, 0.08, 0.85, 0);
    twig.rotation.z = -0.7; arm.add(twig);
    arm.position.set(sx * r1 * 0.8, c1 + 0.15, 0);
    arm.rotation.z = -sx * (Math.PI / 2 - 0.55);
    add(arm);
  }
  return parts;
}

// ---------- textures ----------
export function snowballTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#f2f6ff'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 1400; i++) {
    x.fillStyle = `rgba(${150 + Math.random() * 40},${170 + Math.random() * 40},${205 + Math.random() * 30},${0.15 + Math.random() * 0.35})`;
    x.beginPath(); x.arc(Math.random() * 512, Math.random() * 256, 0.6 + Math.random() * 2.6, 0, Math.PI * 2); x.fill();
  }
  x.strokeStyle = 'rgba(160,180,215,0.35)'; x.lineWidth = 2;
  for (let i = 0; i < 40; i++) {
    x.beginPath();
    const sx = Math.random() * 512, sy = Math.random() * 256;
    x.moveTo(sx, sy); x.quadraticCurveTo(sx + 30 - Math.random() * 60, sy + 20, sx + 60 - Math.random() * 120, sy + 30 - Math.random() * 60);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

export function radialTexture(stops, size = 128) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
