import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Sound } from './audio.js';
import { LEVELS, buildLevel, decorateSnowman, makeNoise, rng, snowballTexture, radialTexture, mats } from './world.js';

// Tunables: change these to make the game easier or harder.
const CFG = {
  groundR: 7.25, playR: 6.3, globeR: 7.6, globeY: 1.3,
  maxTilt: 0.27, gravity: 24, friction: 1.05, iceFriction: 0.1, restitution: 0.42,
  startR: 0.3, maxR: 1.35, snowDepth: 0.16, pack: 0.85, visDepth: 0.2,
  gridN: 128, targets: [0.95, 0.7, 0.48],
  shakeCooldown: 6, shakeShrink: 0.9, introTime: 2.4,
  gyroRange: 14, // Normal; 22 degrees was the original sensitivity
};

const $ = (id) => document.getElementById(id);
const isTouch = matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches);
document.body.classList.toggle('touch', isTouch);
const sound = new Sound();
$('muteBtn').classList.toggle('muted', sound.muted);

// ---------- renderer & scene ----------
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = makeBackground();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6, 0.55, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

function makeBackground() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, '#02051a'); g.addColorStop(0.55, '#0b1838'); g.addColorStop(1, '#1c1530');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 280; i++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.6 + 0.1})`;
    x.beginPath(); x.arc(Math.random() * 1024, Math.random() * 700, Math.random() * 1.2 + 0.2, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Soft halo behind the globe.
const halo = new THREE.Sprite(new THREE.SpriteMaterial({
  map: radialTexture([[0, 'rgba(110,150,255,0.45)'], [0.45, 'rgba(70,100,200,0.12)'], [1, 'rgba(0,0,0,0)']]),
  blending: THREE.AdditiveBlending, depthWrite: false,
}));
halo.scale.set(34, 34, 1); halo.position.set(0, 2.5, -9); scene.add(halo);

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x9fb6ff, 0x2a1d3a, 0.6));
const moon = new THREE.DirectionalLight(0xc4d4ff, 1.5);
moon.position.set(-7, 15, 7);
moon.castShadow = true;
moon.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(moon.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 2, far: 40 });
moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
scene.add(moon);
const warm = new THREE.DirectionalLight(0xffb070, 0.45);
warm.position.set(9, 3, 9); scene.add(warm);

// ---------- the globe ----------
const globe = new THREE.Group();
scene.add(globe);
const levelGroup = new THREE.Group();
globe.add(levelGroup);

// Wooden base with brass rings and a plaque.
const woodTex = (() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#3e2418'; x.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 60; i++) {
    x.strokeStyle = `rgba(${20 + Math.random() * 40},${10 + Math.random() * 20},5,${0.2 + Math.random() * 0.3})`;
    x.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 128;
    x.beginPath(); x.moveTo(0, y);
    for (let px = 0; px <= 512; px += 32) x.lineTo(px, y + Math.sin(px * 0.02 + i) * 3);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1);
  return t;
})();
const baseProfile = [[0, -3.0], [6.3, -3.0], [6.75, -2.9], [6.95, -2.6], [6.95, -1.0], [7.15, -0.75], [7.5, -0.45], [7.56, -0.2], [7.38, 0.04], [0, 0.04]]
  .map(([r, y]) => new THREE.Vector2(r, y));
const base = new THREE.Mesh(new THREE.LatheGeometry(baseProfile, 96), new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42, metalness: 0.05 }));
base.receiveShadow = true;
globe.add(base);
for (const [r, y, t] of [[7.5, -0.2, 0.1], [6.92, -2.75, 0.08]]) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r, t, 12, 128), mats.gold);
  ring.rotation.x = Math.PI / 2; ring.position.y = y; globe.add(ring);
}
const plaqueCanvas = document.createElement('canvas'); plaqueCanvas.width = 1024; plaqueCanvas.height = 200;
const plaqueTex = new THREE.CanvasTexture(plaqueCanvas); plaqueTex.colorSpace = THREE.SRGBColorSpace; plaqueTex.anisotropy = 8;
const plaque = new THREE.Mesh(
  new THREE.CylinderGeometry(6.975, 6.975, 0.85, 32, 1, true, -0.32, 0.64),
  new THREE.MeshStandardMaterial({ map: plaqueTex, metalness: 0.6, roughness: 0.35, emissive: 0x2a1a05, emissiveIntensity: 0.6 })
);
plaque.position.y = -1.8;
globe.add(plaque);
function drawPlaque(text) {
  const x = plaqueCanvas.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 200);
  g.addColorStop(0, '#f6d98a'); g.addColorStop(0.5, '#c99a3e'); g.addColorStop(1, '#8e6522');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 200);
  x.strokeStyle = 'rgba(70,40,10,0.7)'; x.lineWidth = 6; x.strokeRect(18, 18, 988, 164);
  x.fillStyle = '#3a2408'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '100px "Lilita One", sans-serif';
  x.fillText(text, 512, 104);
  plaqueTex.needsUpdate = true;
}

// Glass: a fresnel rim plus two fake reflections, added on top of the scene.
const glass = new THREE.Mesh(
  new THREE.SphereGeometry(CFG.globeR, 96, 64),
  new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        vY = position.y;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vV; varying float vY;
      void main() {
        if (vY < -1.45) discard; // hidden inside the wooden base
        vec3 n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        float f = pow(1.0 - abs(dot(n, vV)), 2.6);
        vec3 L1 = normalize(vec3(-0.55, 0.75, 0.6));
        float s1 = pow(max(dot(n, normalize(L1 + vV)), 0.0), 2000.0) * 0.6;
        vec3 L2 = normalize(vec3(0.8, 0.25, 0.7));
        float s2 = pow(max(dot(n, normalize(L2 + vV)), 0.0), 50.0) * 0.3;
        float back = gl_FrontFacing ? 1.0 : 0.35;
        vec3 col = vec3(0.6, 0.78, 1.0) * f * 0.45 * back + vec3(1.0) * s1 + vec3(1.0, 0.8, 0.6) * s2;
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
);
glass.position.y = CFG.globeY;
glass.renderOrder = 10;
globe.add(glass);

// Snow bank hiding the edge of the ground where it meets the glass.
const bank = new THREE.Mesh(new THREE.TorusGeometry(7.08, 0.45, 12, 128), mats.snow);
bank.rotation.x = Math.PI / 2; bank.scale.z = 0.55; bank.position.y = 0.05; bank.receiveShadow = true;
globe.add(bank);

// ---------- snow field ----------
const N = CFG.gridN, GR = CFG.groundR, CELL = (2 * GR) / N;
const snow = new Float32Array(N * N);
const baseCol = new Float32Array(N * N * 3);
const sparkle = new Float32Array(N * N);
const inside = new Uint8Array(N * N);
const texData = new Uint8Array(N * N * 4);
const snowTex = new THREE.DataTexture(texData, N, N);
snowTex.colorSpace = THREE.SRGBColorSpace;
snowTex.magFilter = THREE.LinearFilter; snowTex.minFilter = THREE.LinearFilter;
snowTex.needsUpdate = true;
const cellX = (i) => ((i + 0.5) / N) * 2 * GR - GR;
const cellZ = (j) => -(((j + 0.5) / N) * 2 * GR - GR);
const cellI = (x) => Math.floor(((x + GR) / (2 * GR)) * N);
const cellJ = (z) => Math.floor(((-z + GR) / (2 * GR)) * N);
const snowAt = (i, j) => snow[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
function sampleSnow(x, z) {
  const fx = ((x + GR) / (2 * GR)) * N - 0.5, fz = ((-z + GR) / (2 * GR)) * N - 0.5;
  const i0 = Math.floor(fx), j0 = Math.floor(fz), tx = fx - i0, tz = fz - j0;
  return (snowAt(i0, j0) * (1 - tx) + snowAt(i0 + 1, j0) * tx) * (1 - tz) + (snowAt(i0, j0 + 1) * (1 - tx) + snowAt(i0 + 1, j0 + 1) * tx) * tz;
}

const SEG = isTouch ? 100 : 150;
const groundGeo = new THREE.PlaneGeometry(2 * GR, 2 * GR, SEG, SEG);
groundGeo.rotateX(-Math.PI / 2);
const gPos = groundGeo.attributes.position;
const bump = new Float32Array(gPos.count);
const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: snowTex, roughness: 0.88, alphaTest: 0.5 }));
ground.position.y = 0.04; ground.receiveShadow = true;
globe.add(ground);

let snowDirty = false, geoClock = 0;
function updateSnowTexture() {
  for (let idx = 0; idx < N * N; idx++) {
    const o = idx * 4;
    if (!inside[idx]) { texData[o + 3] = 0; continue; }
    let s = snow[idx]; s = s * s * (3 - 2 * s);
    const sp = sparkle[idx];
    texData[o] = baseCol[idx * 3] * (1 - s) + 234 * sp * s;
    texData[o + 1] = baseCol[idx * 3 + 1] * (1 - s) + 242 * sp * s;
    texData[o + 2] = baseCol[idx * 3 + 2] * (1 - s) + 255 * sp * s;
    texData[o + 3] = 255;
  }
  snowTex.needsUpdate = true;
}
function updateGroundGeometry() {
  for (let v = 0; v < gPos.count; v++) {
    gPos.setY(v, sampleSnow(gPos.getX(v), gPos.getZ(v)) * CFG.visDepth + bump[v]);
  }
  gPos.needsUpdate = true;
  groundGeo.computeVertexNormals();
}

// ---------- falling snow inside the globe ----------
const FLAKES = isTouch ? 900 : 1700;
const fPos = new Float32Array(FLAKES * 3), fVel = new Float32Array(FLAKES * 3);
const FLAKE_R = CFG.globeR - 0.4;
function spawnFlake(i, anywhere) {
  const r = Math.sqrt(Math.random()) * (anywhere ? 6.6 : 5.2), a = Math.random() * Math.PI * 2;
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  const top = Math.sqrt(Math.max(0, FLAKE_R * FLAKE_R - r * r));
  fPos[i * 3] = x; fPos[i * 3 + 2] = z;
  fPos[i * 3 + 1] = anywhere ? 0.3 + Math.random() * (CFG.globeY + top - 0.3) : CFG.globeY + top - Math.random() * 0.8;
  fVel[i * 3] = 0; fVel[i * 3 + 1] = -0.4 - Math.random() * 0.4; fVel[i * 3 + 2] = 0;
}
for (let i = 0; i < FLAKES; i++) spawnFlake(i, true);
const flakeGeo = new THREE.BufferGeometry();
flakeGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({
  size: 0.11, map: radialTexture([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']], 64),
  transparent: true, depthWrite: false, color: 0xffffff,
}));
globe.add(flakes);
function updateFlakes(dt, blizzard) {
  for (let i = 0; i < FLAKES; i++) {
    const o = i * 3;
    let x = fPos[o], y = fPos[o + 1], z = fPos[o + 2];
    fVel[o + 1] += (-0.5 - fVel[o + 1]) * 0.8 * dt;
    fVel[o] += (Math.sin(clock * 0.7 + i) * 0.18 - fVel[o]) * 0.6 * dt;
    fVel[o + 2] += (Math.cos(clock * 0.6 + i * 1.3) * 0.18 - fVel[o + 2]) * 0.6 * dt;
    if (blizzard > 0) {
      fVel[o] += (-z * 2.2 + x * 0.3) * blizzard * dt;
      fVel[o + 2] += (x * 2.2 + z * 0.3) * blizzard * dt;
      fVel[o + 1] += (Math.random() - 0.42) * 9 * blizzard * dt;
    }
    x += fVel[o] * dt; y += fVel[o + 1] * dt; z += fVel[o + 2] * dt;
    const dy = y - CFG.globeY;
    if (y < 0.12 || x * x + dy * dy + z * z > FLAKE_R * FLAKE_R) spawnFlake(i, blizzard > 0.2);
    else { fPos[o] = x; fPos[o + 1] = y; fPos[o + 2] = z; }
  }
  flakeGeo.attributes.position.needsUpdate = true;
}

// ---------- the player's snowball ----------
const ballMat = new THREE.MeshStandardMaterial({ map: snowballTexture(), roughness: 0.85, emissive: 0x1a2233, emissiveIntensity: 0.5 });
const ballGeo = new THREE.SphereGeometry(1, 40, 28);
const ballMesh = new THREE.Mesh(ballGeo, ballMat);
ballMesh.castShadow = true;
globe.add(ballMesh);
const ball = { x: 0, z: 0, vx: 0, vz: 0, r: CFG.startR, pop: 1 };

// Target ring where the snowman goes.
const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.2, 0.8), transparent: true, opacity: 0.9, depthWrite: false });
const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 8, 72), ringMat);
ring.rotation.x = -Math.PI / 2;
const spotGlow = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshBasicMaterial({
  map: radialTexture([[0, 'rgba(255,210,120,0.5)'], [0.6, 'rgba(255,190,90,0.12)'], [1, 'rgba(0,0,0,0)']]),
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
}));
spotGlow.rotation.x = -Math.PI / 2;
globe.add(ring, spotGlow);

// Celebration sparkles.
const SPARKS = 220;
const sPos = new Float32Array(SPARKS * 3), sVel = new Float32Array(SPARKS * 3), sCol = new Float32Array(SPARKS * 3);
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
sparkGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));
const sparkMat = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
const sparks = new THREE.Points(sparkGeo, sparkMat);
globe.add(sparks);
let sparkLife = 0;
function burst(x, y, z) {
  const palette = [[5, 3.6, 1], [5, 0.8, 0.6], [3, 4, 5], [1, 4, 1.6]];
  for (let i = 0; i < SPARKS; i++) {
    const a = Math.random() * Math.PI * 2, up = 3 + Math.random() * 5, out = 1 + Math.random() * 3;
    sPos.set([x, y, z], i * 3);
    sVel.set([Math.cos(a) * out, up, Math.sin(a) * out], i * 3);
    sCol.set(palette[i % 4], i * 3);
  }
  sparkGeo.attributes.color.needsUpdate = true;
  sparkLife = 3;
}
function updateSparks(dt) {
  if (sparkLife <= 0) return;
  sparkLife -= dt;
  for (let i = 0; i < SPARKS; i++) {
    const o = i * 3;
    sVel[o + 1] -= 6 * dt;
    sVel[o] *= 0.99; sVel[o + 2] *= 0.99;
    sPos[o] += sVel[o] * dt; sPos[o + 1] = Math.max(0.1, sPos[o + 1] + sVel[o + 1] * dt); sPos[o + 2] += sVel[o + 2] * dt;
  }
  sparkMat.opacity = Math.min(1, sparkLife);
  sparkGeo.attributes.position.needsUpdate = true;
}

// ---------- game state ----------
let state = 'title';
let level = LEVELS[0], levelIndex = 0, built = null, colliders = [];
let stage = 0, timeLeft = 0, introLeft = 0, delivering = null;
let shakeCd = 0, blizzard = 0, camShake = 0, clock = 0, attractY = 0;
let snowman = null, snowmanCollider = null, decoParts = [], decoClock = 0;
let lastHint = -10, lastThud = 0, lastTickSec = -1, meltAnim = 0;
let starsByLevel = [];
const tilt = { x: 0, z: 0 };

function loadLevel(i) {
  levelIndex = i; level = LEVELS[i];
  levelGroup.traverse((o) => { if (o.geometry && o.geometry !== ballGeo) o.geometry.dispose(); });
  levelGroup.clear();
  built = buildLevel(level, levelGroup);
  colliders = built.colliders.slice();

  const n = makeNoise(level.seed), n2 = makeNoise(level.seed + 50), r = rng(level.seed);
  for (let j = 0; j < N; j++) for (let k = 0; k < N; k++) {
    const idx = j * N + k, x = cellX(k), z = cellZ(j);
    inside[idx] = Math.hypot(x, z) < GR - 0.08 ? 1 : 0;
    const v = 0.8 + 0.4 * n2(x * 1.4, z * 1.4);
    let col = level.ground;
    if (built.ices.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.1)) col = [60, 92, 120];
    baseCol[idx * 3] = Math.min(255, col[0] * v); baseCol[idx * 3 + 1] = Math.min(255, col[1] * v); baseCol[idx * 3 + 2] = Math.min(255, col[2] * v);
    sparkle[idx] = 0.92 + 0.08 * r();
    snow[idx] = inside[idx] && !built.noSnow(x, z) ? Math.min(1, Math.max(0, level.snow(x, z, n))) : 0;
  }
  for (let v = 0; v < gPos.count; v++) bump[v] = (n2(gPos.getX(v) * 1.1 + 7, gPos.getZ(v) * 1.1) - 0.5) * 0.06;
  updateSnowTexture(); updateGroundGeometry();

  stage = 0; delivering = null; decoParts = [];
  snowman = new THREE.Group();
  snowman.position.set(level.spot[0], 0.04, level.spot[1]);
  levelGroup.add(snowman);
  snowmanCollider = { x: level.spot[0], z: level.spot[1], r: CFG.targets[0], snowman: true };
  ring.position.set(level.spot[0], CFG.visDepth + 0.06, level.spot[1]); ring.scale.setScalar(1);
  spotGlow.position.set(level.spot[0], CFG.visDepth + 0.04, level.spot[1]);
  ring.visible = spotGlow.visible = true;

  resetBall(false);
  timeLeft = level.time; shakeCd = 0; blizzard = 0; meltAnim = 0; lastTickSec = -1;
  drawPlaque(level.name);
}

function resetBall(pop) {
  ball.x = level.spawn[0]; ball.z = level.spawn[1]; ball.vx = ball.vz = 0;
  ball.r = CFG.startR; ball.pop = pop ? 0 : 1;
  ballMesh.visible = true;
  if (pop) sound.pop();
}

function startLevel(i) {
  hideCard();
  loadLevel(i);
  state = 'playing';
  introLeft = CFG.introTime;
  $('levelName').innerHTML = `<small>Globe ${i + 1}</small>${level.name}`;
  const b = $('banner');
  b.innerHTML = `<span>Globe ${i + 1} of ${LEVELS.length}</span><strong>${level.name}</strong><em>${level.blurb}</em>`;
  b.classList.add('show');
  setTimeout(() => b.classList.remove('show'), 2600);
  calibrate();
}

// ---------- input ----------
const keys = new Set();
const ptr = { x: 0, y: 0, active: false };
const joy = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
const gyro = { active: false, beta: 0, gamma: 0, b0: 0, g0: 0, angle: 0, calibrated: false, source: '', relativeAt: -Infinity };
const sensitivities = [
  { name: 'Low', range: 22 }, // Jay's original setting
  { name: 'Normal', range: 14 },
  { name: 'High', range: 8 },
];
let sensitivityIndex = 1;
try {
  const stored = localStorage.getItem('snowglobe-tilt-sensitivity');
  const index = sensitivities.findIndex(s => s.name === stored);
  if (index >= 0) sensitivityIndex = index;
} catch {}
function renderSensitivity() {
  const s = sensitivities[sensitivityIndex];
  CFG.gyroRange = s.range;
  $('sensitivityLabel').textContent = s.name;
  $('sensitivityBtn').setAttribute('aria-label', 'Tilt sensitivity: ' + s.name + '. Tap to change.');
}
renderSensitivity();
$('sensitivityBtn').addEventListener('click', () => {
  sensitivityIndex = (sensitivityIndex + 1) % sensitivities.length;
  renderSensitivity();
  try { localStorage.setItem('snowglobe-tilt-sensitivity', sensitivities[sensitivityIndex].name); } catch {}
});
function tiltStatus(message, mode) {
  if (!isTouch) return;
  const status = $('tiltStatus');
  if (status.textContent !== message) status.textContent = message;
  status.dataset.state = mode;
  const ready = mode === 'active';
  const recenter = $('recenterBtn');
  recenter.dataset.ready = String(ready);
  recenter.title = ready ? 'Recenter tilt' : 'Enable tilt controls';
  recenter.setAttribute('aria-label', recenter.title);
}
const screenAngle = () => ((Number(screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360;
const angleDelta = (value, zero) => ((value - zero + 540) % 360) - 180;

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (k === ' ') doShake();
  if (k === 'm') toggleMute();
  if (k === 'enter' && !$('card').classList.contains('hidden')) $('cardBtn').click();
  if (k === 'enter' && state === 'title') $('startBtn').click();
  if (k === 'r' && state === 'playing') startLevel(levelIndex);
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); ptr.active = false; });

canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; ptr.active = true;
  } else if (joy.active && e.pointerId === joy.id) {
    const s = Math.min(innerWidth, innerHeight) * 0.18;
    joy.x = (e.clientX - joy.ox) / s; joy.y = (e.clientY - joy.oy) / s;
  }
});
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' && !joy.active) {
    Object.assign(joy, { active: true, id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 });
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  }
});
const endJoy = (e) => { if (e.pointerId === joy.id) joy.active = false; };
canvas.addEventListener('pointerup', endJoy);
canvas.addEventListener('pointercancel', endJoy);
canvas.addEventListener('lostpointercapture', endJoy);
document.addEventListener('mouseleave', () => { ptr.active = false; });

function onOrient(e) {
  if (document.hidden || !Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return;
  // Prefer relative orientation. Some browsers deliver only the absolute event.
  const source = e.type === 'deviceorientationabsolute' ? 'absolute' : 'relative';
  const now = performance.now();
  if (source === 'relative') gyro.relativeAt = now;
  else if (now - gyro.relativeAt < 1000) return;
  const angle = screenAngle();
  if (!gyro.active || gyro.source !== source || gyro.angle !== angle) gyro.calibrated = false;
  gyro.beta = e.beta;
  gyro.gamma = e.gamma;
  gyro.angle = angle;
  gyro.source = source;
  gyro.active = true;
  if (!gyro.calibrated) calibrate();
  tiltStatus('Tilt active', 'active');
}
function calibrate() {
  gyro.b0 = gyro.beta;
  gyro.g0 = gyro.gamma;
  gyro.angle = screenAngle();
  gyro.calibrated = gyro.active;
}
let lastMotionShake = 0;
function onMotion(e) {
  if (document.hidden) return;
  const valid = (v) => v && [v.x, v.y, v.z].every(Number.isFinite);
  const a = e.acceleration;
  let m = 0;
  if (valid(a)) m = Math.hypot(a.x, a.y, a.z);
  else if (valid(e.accelerationIncludingGravity)) {
    const g = e.accelerationIncludingGravity;
    m = Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81) * 1.3;
  }
  if (m > 21 && clock - lastMotionShake > 1) { lastMotionShake = clock; doShake(); }
}
let permissionPending = false, motionCheck = 0;
function enableMotion() {
  if (!isTouch || permissionPending) return;
  if (!window.isSecureContext) {
    tiltStatus('Open the HTTPS game link to use tilt. Drag to steer.', 'unavailable');
    return;
  }
  permissionPending = true;
  gyro.active = false; gyro.calibrated = false; gyro.relativeAt = -Infinity;
  tiltStatus('Checking motion access…', 'waiting');
  const attempt = ++motionCheck;
  // Both requests start synchronously from a tap. Failure of either must
  // not prevent the other from working.
  function request(api) {
    try {
      return typeof api?.requestPermission === 'function'
        ? Promise.resolve(api.requestPermission()).then(r => r === 'granted', () => false)
        : Promise.resolve(true);
    } catch { return Promise.resolve(false); }
  }
  const orientation = request(window.DeviceOrientationEvent);
  const motion = request(window.DeviceMotionEvent);
  orientation.then(granted => {
    if (attempt !== motionCheck) return;
    permissionPending = false;
    if (granted) {
      addEventListener('deviceorientation', onOrient);
      addEventListener('deviceorientationabsolute', onOrient);
      setTimeout(() => {
        if (attempt === motionCheck && !gyro.active) {
          tiltStatus('No tilt signal. Drag to steer or tap the crosshair to retry.', 'unavailable');
        }
      }, 1800);
    } else {
      removeEventListener('deviceorientation', onOrient);
      removeEventListener('deviceorientationabsolute', onOrient);
      tiltStatus('Tilt permission denied. Drag to steer or tap the crosshair to retry.', 'unavailable');
    }
  });
  motion.then(granted => {
    if (attempt !== motionCheck) return;
    if (granted) addEventListener('devicemotion', onMotion);
    else removeEventListener('devicemotion', onMotion);
  });
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    gyro.active = false; gyro.calibrated = false; gyro.relativeAt = -Infinity;
    joy.active = false;
    tiltStatus('Waiting for tilt signal…', 'waiting');
  }
});

const clamp1 = (v) => Math.max(-1, Math.min(1, v));
const dead = (v, d) => (Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d));
// Returns where the player wants the ball to go: sx = right, sy = toward the viewer.
function readInput() {
  let kx = 0, ky = 0;
  if (keys.has('arrowleft') || keys.has('a')) kx -= 1;
  if (keys.has('arrowright') || keys.has('d')) kx += 1;
  if (keys.has('arrowup') || keys.has('w')) ky -= 1;
  if (keys.has('arrowdown') || keys.has('s')) ky += 1;
  if (kx || ky) { const l = Math.hypot(kx, ky); return [kx / l, ky / l]; }
  // A finger can override tilt immediately, including on devices with unreliable sensors.
  if (joy.active) return [clamp1(dead(joy.x, 0.08)), clamp1(dead(joy.y, 0.08))];
  if (gyro.active && gyro.calibrated) {
    if (gyro.angle !== screenAngle()) return [0, 0];
    const db = angleDelta(gyro.beta, gyro.b0), dg = angleDelta(gyro.gamma, gyro.g0);
    const ang = gyro.angle;
    let sx = dg, sy = db;
    if (ang === 90) { sx = db; sy = -dg; }
    else if (ang === 180) { sx = -dg; sy = -db; }
    else if (ang === 270) { sx = -db; sy = dg; }
    return [dead(clamp1(sx / CFG.gyroRange), 0.03), dead(clamp1(sy / CFG.gyroRange), 0.03)];
  }
  if (ptr.active) return [clamp1(dead(ptr.x, 0.05) / 0.6), clamp1(dead(ptr.y, 0.05) / 0.6)];
  return [0, 0];
}

// ---------- physics ----------
const gLocal = new THREE.Vector3(), invQ = new THREE.Quaternion(), rollQ = new THREE.Quaternion(), rollAxis = new THREE.Vector3();
function stepBall(dt) {
  invQ.copy(globe.quaternion).invert();
  gLocal.set(0, -1, 0).applyQuaternion(invQ);
  ball.vx += gLocal.x * CFG.gravity * dt;
  ball.vz += gLocal.z * CFG.gravity * dt;
  const onIce = built.ices.some((c) => Math.hypot(ball.x - c.x, ball.z - c.z) < c.r);
  const damp = Math.exp(-(onIce ? CFG.iceFriction : CFG.friction) * dt);
  ball.vx *= damp; ball.vz *= damp;
  ball.x += ball.vx * dt; ball.z += ball.vz * dt;

  const list = stage > 0 ? colliders.concat(snowmanCollider) : colliders;
  for (const c of list) {
    const dx = ball.x - c.x, dz = ball.z - c.z, d = Math.hypot(dx, dz), min = c.r + ball.r * 0.9;
    if (d < min && d > 1e-5) {
      if (c.snowman && ball.r >= CFG.targets[stage] * 0.98) { deliver(); return; }
      const nx = dx / d, nz = dz / d;
      ball.x = c.x + nx * min; ball.z = c.z + nz * min;
      const vn = ball.vx * nx + ball.vz * nz;
      if (vn < 0) {
        ball.vx -= (1 + CFG.restitution) * vn * nx; ball.vz -= (1 + CFG.restitution) * vn * nz;
        impact(-vn);
        if (c.snowman) hint(`Too small for the ${['base', 'middle', 'head'][stage]}: roll up more snow`);
      }
    }
  }
  const d = Math.hypot(ball.x, ball.z), max = CFG.playR - ball.r;
  if (d > max) {
    const nx = ball.x / d, nz = ball.z / d;
    ball.x = nx * max; ball.z = nz * max;
    const vn = ball.vx * nx + ball.vz * nz;
    if (vn > 0) { ball.vx -= (1 + CFG.restitution) * vn * nx; ball.vz -= (1 + CFG.restitution) * vn * nz; impact(vn); }
  }
}
function impact(v) {
  if (v > 1.2 && clock - lastThud > 0.1) { lastThud = clock; sound.thud(Math.min(1, v / 7)); camShake = Math.max(camShake, Math.min(0.15, v * 0.02)); }
}

function collect(dt) {
  const sp = Math.hypot(ball.vx, ball.vz);
  if (sp < 0.12) return 0;
  const cr = ball.r * 0.72;
  const i0 = Math.max(0, cellI(ball.x - cr)), i1 = Math.min(N - 1, cellI(ball.x + cr));
  const j0 = Math.max(0, cellJ(ball.z + cr)), j1 = Math.min(N - 1, cellJ(ball.z - cr));
  const k = Math.min(1, dt * (5 + sp * 2.5));
  let got = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const dx = cellX(i) - ball.x, dz = cellZ(j) - ball.z;
    if (dx * dx + dz * dz > cr * cr) continue;
    const idx = j * N + i, s = snow[idx];
    if (s <= 0.002) continue;
    const t = s * k; snow[idx] = s - t; got += t;
  }
  if (got > 0) {
    const vol = got * CELL * CELL * CFG.snowDepth * CFG.pack;
    ball.r = Math.min(CFG.maxR, Math.cbrt(ball.r ** 3 + (vol * 3) / (4 * Math.PI)));
    snowDirty = true;
  }
  return got;
}

function stackY(k) {
  const [r0, r1, r2] = CFG.targets;
  const c0 = r0 * 0.92, c1 = c0 + (r0 + r1) * 0.82, c2 = c1 + (r1 + r2) * 0.82;
  return [c0, c1, c2][k];
}

function deliver() {
  if (delivering) return;
  delivering = {
    t: 0, k: stage,
    from: ballMesh.position.clone(),
    to: new THREE.Vector3(level.spot[0], 0.04 + stackY(stage), level.spot[1]),
    r0: ball.r, r1: CFG.targets[stage],
  };
  ball.vx = ball.vz = 0;
  sound.chime();
  sound.setCrunch(0);
}
function stepDelivery(dt) {
  const d = delivering;
  d.t = Math.min(1, d.t + dt / 0.8);
  const e = d.t < 0.5 ? 2 * d.t * d.t : 1 - Math.pow(-2 * d.t + 2, 2) / 2;
  ballMesh.position.lerpVectors(d.from, d.to, e);
  ballMesh.position.y += Math.sin(Math.PI * d.t) * 1.4;
  ballMesh.scale.setScalar(d.r0 + (d.r1 - d.r0) * e);
  if (d.t >= 1) {
    const part = ballMesh.clone();
    part.position.set(0, stackY(d.k), 0);
    part.scale.setScalar(d.r1);
    snowman.add(part);
    stage++;
    delivering = null;
    sound.thud(0.5);
    camShake = 0.12;
    if (stage === 1) ring.scale.setScalar(CFG.targets[0] + 0.3);
    if (stage >= 3) complete();
    else resetBall(true);
  }
}

function complete() {
  state = 'complete';
  ballMesh.visible = false; ring.visible = spotGlow.visible = false;
  sound.setCrunch(0); sound.setHiss(0);
  const [, r1, r2] = CFG.targets;
  decoParts = decorateSnowman(snowman, stackY(1), stackY(2), r1, r2);
  decoParts.forEach((p) => p.scale.setScalar(0.001));
  decoClock = 0;
  burst(level.spot[0], stackY(2) + 0.6, level.spot[1]);
  sound.fanfare();
  const frac = timeLeft / level.time;
  const stars = frac > 0.5 ? 3 : frac > 0.25 ? 2 : 1;
  starsByLevel[levelIndex] = stars;
  const best = saveBest(levelIndex, timeLeft);
  const i = levelIndex;
  setTimeout(() => {
    if (i === LEVELS.length - 1) {
      const total = starsByLevel.reduce((a, b) => a + (b || 0), 0);
      showCard({
        eyebrow: 'All three globes', title: 'Merry Christmas!',
        stars: `<span>${total}</span> / ${LEVELS.length * 3} ★`,
        body: 'Three snowmen, three globes. Pass the phone to the next person.',
        btn: 'Play again', onClick: () => { starsByLevel = []; startLevel(0); },
      });
    } else {
      showCard({
        eyebrow: `Globe ${i + 1} complete`, title: 'Snowman built',
        stars: starRow(stars),
        body: `${fmt(timeLeft)} to spare.${best ? ' New best!' : ''}`,
        btn: 'Next globe', onClick: () => startLevel(i + 1),
      });
    }
  }, 2200);
}

function fail() {
  state = 'failed';
  meltAnim = 1;
  sound.fail(); sound.setCrunch(0); sound.setHiss(0);
  const left = 3 - stage;
  const i = levelIndex;
  setTimeout(() => showCard({
    eyebrow: `Globe ${i + 1}`, title: 'The snow melted',
    stars: '',
    body: `The snowman still needed ${left === 1 ? 'its head' : left === 2 ? 'a middle and a head' : 'all three snowballs'}. Bigger balls collect snow faster, so keep rolling over fresh snow.`,
    btn: 'Try again', onClick: () => startLevel(i),
  }), 1400);
}

function doShake() {
  if (state !== 'playing' || shakeCd > 0 || delivering) return;
  shakeCd = CFG.shakeCooldown; blizzard = 1; camShake = 0.45;
  const r = Math.random;
  for (let b = 0; b < 9; b++) {
    const rad = 0.9 + r() * 1.5, amt = 0.55 + r() * 0.45;
    const rr = Math.sqrt(r()) * CFG.playR, a = r() * Math.PI * 2;
    const cx = Math.cos(a) * rr, cz = Math.sin(a) * rr;
    const i0 = Math.max(0, cellI(cx - rad)), i1 = Math.min(N - 1, cellI(cx + rad));
    const j0 = Math.max(0, cellJ(cz + rad)), j1 = Math.min(N - 1, cellJ(cz - rad));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = cellX(i), z = cellZ(j), d = Math.hypot(x - cx, z - cz);
      const idx = j * N + i;
      if (d < rad && inside[idx] && !built.noSnow(x, z)) snow[idx] = Math.min(1, snow[idx] + amt * (1 - (d / rad) ** 2));
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const idx = j * N + i;
    if (inside[idx] && !built.noSnow(cellX(i), cellZ(j))) snow[idx] = Math.min(1, snow[idx] + 0.1);
  }
  snowDirty = true;
  const a = r() * Math.PI * 2;
  ball.vx += Math.cos(a) * 5.5; ball.vz += Math.sin(a) * 5.5;
  ball.r = Math.max(CFG.startR, ball.r * CFG.shakeShrink);
  for (let i = 0; i < FLAKES; i++) { fVel[i * 3] += (r() - 0.5) * 4; fVel[i * 3 + 1] += r() * 4; fVel[i * 3 + 2] += (r() - 0.5) * 4; }
  sound.whoosh();
  toast('Blizzard! Fresh snow everywhere');
}

// ---------- UI helpers ----------
let toastTimer = 0;
function toast(msg, ms = 1800) {
  const t = $('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}
function hint(msg) { if (clock - lastHint > 2.6) { lastHint = clock; toast(msg, 2000); } }
const fmt = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const starRow = (n) => '★'.repeat(n) + `<span class="off">${'★'.repeat(3 - n)}</span>`;
function saveBest(i, t) {
  try {
    const best = JSON.parse(localStorage.getItem('snowglobe.best') || '{}');
    if (!(best[i] >= t)) { best[i] = t; localStorage.setItem('snowglobe.best', JSON.stringify(best)); return true; }
  } catch {}
  return false;
}
function showCard({ eyebrow, title, stars, body, btn, onClick }) {
  $('cardEyebrow').textContent = eyebrow;
  $('cardTitle').textContent = title;
  $('cardStars').innerHTML = stars;
  $('cardBody').textContent = body;
  const b = $('cardBtn');
  b.textContent = btn;
  b.onclick = () => { sound.click(); onClick(); };
  $('card').classList.remove('hidden');
  setTimeout(() => b.focus(), 60);
}
function hideCard() { $('card').classList.add('hidden'); }
function toggleMute() { sound.setMuted(!sound.muted); $('muteBtn').classList.toggle('muted', sound.muted); }

$('muteBtn').addEventListener('click', () => { sound.init(); toggleMute(); });
$('shakeBtn').addEventListener('click', () => doShake());
$('recenterBtn').addEventListener('click', () => {
  if (!gyro.active) { enableMotion(); return; }
  calibrate();
  toast('Tilt recentred');
});
$('startBtn').addEventListener('click', () => {
  sound.init();
  enableMotion();
  sound.click();
  $('title').classList.add('leaving');
  setTimeout(() => $('title').classList.add('hidden'), 700);
  $('hud').classList.remove('hidden');
  attractY = Math.atan2(Math.sin(attractY), Math.cos(attractY));
  starsByLevel = [];
  startLevel(0);
});

const hudEls = {
  timer: $('timer'), fill: $('meterFill'), label: $('meterLabel'), shake: $('shakeBtn'),
  dots: [...document.querySelectorAll('#progress span')],
};
const STAGE_LABEL = ['Roll a big base', 'Now roll the middle', 'Last one: the head'];
function updateHud() {
  hudEls.timer.textContent = fmt(timeLeft);
  hudEls.timer.classList.toggle('low', state === 'playing' && timeLeft <= 15);
  const target = CFG.targets[Math.min(stage, 2)];
  const ready = !delivering && ball.r >= target * 0.98 && state === 'playing';
  hudEls.fill.style.width = `${Math.min(1, ball.r / target) * 100}%`;
  hudEls.fill.classList.toggle('ready', ready);
  hudEls.label.classList.toggle('ready', ready);
  hudEls.label.textContent = state === 'complete' ? 'Snowman built!' : ready ? 'Ready! Roll it into the glowing ring' : STAGE_LABEL[Math.min(stage, 2)];
  hudEls.dots.forEach((d) => {
    const k = +d.dataset.k;
    d.classList.toggle('done', k < stage);
    d.classList.toggle('current', k === stage && state === 'playing');
  });
  hudEls.shake.style.setProperty('--cd', (shakeCd / CFG.shakeCooldown).toFixed(3));
  hudEls.shake.classList.toggle('ready', shakeCd <= 0 && state === 'playing');
}

// QR code so people can join on their phones.
function setupQr() {
  if (!/^https?:/.test(location.protocol) || !window.QRCode) return;
  const url = new URL(location.pathname, location.origin).href;
  new window.QRCode($('qr'), { text: url, width: 208, height: 208, colorDark: '#0b1230', colorLight: '#ffffff' });
  $('qrBox').classList.remove('hidden');
}
if (window.QRCode) setupQr(); else addEventListener('load', setupQr);

// ---------- camera ----------
const camTarget = new THREE.Vector3(), camDir = new THREE.Vector3(0, 0.42, 1).normalize();
const pan = new THREE.Vector2();
let camDist = 20;
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camDist = Math.max(8.1 / tanH, 8.6 / (tanH * camera.aspect));
}
addEventListener('resize', resize);
resize();
function placeCamera(dt) {
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfH = camDist * tanH, halfW = halfH * camera.aspect;
  let px = 0, py = 0;
  if (state === 'title') { if (camera.aspect > 1.1) px = -halfW * 0.3; else py = -halfH * 0.4; }
  const k = 1 - Math.exp(-3 * dt);
  pan.x += (px - pan.x) * k; pan.y += (py - pan.y) * k;
  camTarget.set(pan.x, 2.0 + pan.y, 0);
  camera.position.copy(camTarget).addScaledVector(camDir, camDist);
  if (camShake > 0) {
    camera.position.x += (Math.random() - 0.5) * camShake;
    camera.position.y += (Math.random() - 0.5) * camShake;
    camShake = Math.max(0, camShake - dt * 1.2);
  }
  camera.lookAt(camTarget);
}

// ---------- main loop ----------
function update(dt) {
  clock += dt;

  // Tilt the globe toward where the player is pointing.
  if (state === 'title') {
    attractY += dt * 0.12;
    tilt.x = 0.07 * Math.sin(clock * 0.4); tilt.z = 0.05 * Math.sin(clock * 0.31);
  } else {
    attractY *= Math.exp(-3 * dt);
    const [sx, sy] = state === 'playing' && !delivering ? readInput() : [0, 0];
    let tx = sy * CFG.maxTilt, tz = -sx * CFG.maxTilt;
    const m = Math.hypot(tx, tz);
    if (m > CFG.maxTilt) { tx *= CFG.maxTilt / m; tz *= CFG.maxTilt / m; }
    const k = 1 - Math.exp(-7 * dt);
    tilt.x += (tx - tilt.x) * k; tilt.z += (tz - tilt.z) * k;
  }
  globe.rotation.set(tilt.x, attractY, tilt.z);
  globe.position.set(0, 0, 0);
  if (blizzard > 0) {
    globe.position.set((Math.random() - 0.5) * 0.25 * blizzard, (Math.random() - 0.5) * 0.15 * blizzard, 0);
    blizzard = Math.max(0, blizzard - dt / 3);
  }

  let crunch = 0, hiss = 0;
  if (state === 'playing') {
    if (introLeft > 0) introLeft -= dt;
    else {
      timeLeft -= dt;
      const sec = Math.ceil(timeLeft);
      if (timeLeft <= 10 && sec !== lastTickSec) { lastTickSec = sec; sound.tick(sec % 2 === 0); }
      if (timeLeft <= 0) { timeLeft = 0; fail(); }
    }
    shakeCd = Math.max(0, shakeCd - dt);
    if (!delivering && state === 'playing') {
      stepBall(dt / 2);
      if (!delivering) stepBall(dt / 2);
      if (!delivering) {
        const got = collect(dt);
        const sp = Math.hypot(ball.vx, ball.vz);
        crunch = got > 0 ? Math.min(0.55, sp * 0.09) : 0;
        for (const m of built.melts) {
          const d = Math.hypot(ball.x - m.x, ball.z - m.z);
          if (d < m.r) {
            const heat = 1 - d / m.r;
            ball.r = Math.max(0.22, ball.r - heat * 0.25 * dt);
            hiss = Math.max(hiss, heat);
            if (heat > 0.3) hint('Too hot! The fire is melting your snowball');
          }
        }
        // Stage 0: drop the base by rolling into the ring.
        if (stage === 0 && Math.hypot(ball.x - level.spot[0], ball.z - level.spot[1]) < 0.9) {
          if (ball.r >= CFG.targets[0] * 0.98) deliver();
          else hint('Too small for the base: roll up more snow first');
        }
      }
    }
  }
  sound.setCrunch(crunch);
  sound.setHiss(hiss * 0.3);
  if (delivering) stepDelivery(dt);

  // Snowball transform.
  if (!delivering && ballMesh.visible) {
    const sp = Math.hypot(ball.vx, ball.vz);
    if (sp > 1e-4 && state === 'playing') {
      rollAxis.set(ball.vz, 0, -ball.vx).normalize();
      rollQ.setFromAxisAngle(rollAxis, (sp * dt) / ball.r);
      ballMesh.quaternion.premultiply(rollQ);
    }
    if (ball.pop < 1) ball.pop = Math.min(1, ball.pop + dt * 3);
    const p = ball.pop < 1 ? 1 - Math.pow(1 - ball.pop, 3) * Math.cos(ball.pop * 8) : 1;
    let r = ball.r * p;
    if (meltAnim > 0) { meltAnim = Math.max(0, meltAnim - dt * 0.8); r *= meltAnim; }
    const h = sampleSnow(ball.x, ball.z) * CFG.visDepth * 0.35;
    ballMesh.position.set(ball.x, 0.04 + h + r, ball.z);
    ballMesh.scale.setScalar(Math.max(0.001, r));
  }

  // Target ring pulses, and turns green when the ball is big enough.
  const ready = state === 'playing' && ball.r >= CFG.targets[Math.min(stage, 2)] * 0.98;
  const pulse = 0.75 + 0.25 * Math.sin(clock * 4);
  ringMat.color.setRGB(ready ? 0.8 * pulse : 3 * pulse, ready ? 4 * pulse : 2.2 * pulse, ready ? 2 * pulse : 0.8 * pulse);
  spotGlow.material.opacity = 0.6 + 0.4 * Math.sin(clock * 4);

  // Snowman decorations pop in one by one.
  if (decoParts.length) {
    decoClock += dt;
    decoParts.forEach((p, i) => {
      const t = Math.min(1, Math.max(0, (decoClock - i * 0.06) * 4));
      const s = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.35 - (1 - t) : 1;
      p.scale.setScalar(Math.max(0.001, s));
    });
    if (decoClock > decoParts.length * 0.06 + 0.5) decoParts = [];
  }
  if (snowman && state === 'complete') snowman.rotation.y = Math.sin(clock * 1.5) * 0.12;

  updateFlakes(dt, blizzard);
  updateSparks(dt);
  if (built) for (const u of built.updaters) u(clock, dt);

  if (snowDirty) {
    updateSnowTexture();
    geoClock -= dt;
    if (geoClock <= 0) { updateGroundGeometry(); geoClock = isTouch ? 0.08 : 0.05; snowDirty = false; }
  }

  placeCamera(dt);
  if (state !== 'title') updateHud();
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  composer.render();
}

// Boot: show level 1 slowly spinning behind the title screen.
document.fonts.load('100px "Lilita One"').catch(() => {}).finally(() => drawPlaque(level.name));
loadLevel(0);
requestAnimationFrame((t) => { last = t; frame(t); $('loading').classList.add('gone'); });

// Small hook for testing from the console.
window.__snowglobe = { CFG, ball, step(n) { for (let i = 0; i < n; i++) update(1 / 60); }, get state() { return state; }, get stage() { return stage; }, startLevel, doShake };
