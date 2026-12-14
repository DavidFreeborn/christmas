import { TAU, clamp, elements, ellipsePoint, orbitPosition, orbitPathKey, segmentGeometry } from './orbits.js';
import { PART_COLOURS, pitchInfo } from './music.js';
import { eventPart } from './compiler.js';

const STAR_COLOR = '#ffe0a3';
const RGB = {
  grid: 'rgba(143,167,194,.17)',
  dimGrid: 'rgba(124,151,184,.085)',
  letters: '#a5b3c1',
  faintOrbit: '#61748a',
};

const dot = (ctx, x, y, radius, color) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
};

const pathBetween = (ctx, a, b) => {
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
};

function rangeDistance(point, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const u = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1);
  return { distance: Math.hypot(point.x - a.x - dx * u, point.y - a.y - dy * u), u };
}

function randomSky() {
  let seed = 36122217;
  function next() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  return Array.from({ length: 191 }, () => [next(), next(), next(), next()]);
}

export class OrbitalStage {
  constructor(canvas, refresh) {
    this.canvas = canvas;
    this.refresh = refresh;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.background = document.createElement('canvas');
    this.field = document.createElement('canvas');
    this.stars = randomSky();
    this.selected = null;
    this.hover = null;
    this.geometryDirty = true;
    this.backgroundDirty = true;
    this.paths = [];
    this.radius = 1.7;
    this.dpr = 1;
    this.width = 0;
    this.height = 0;
    new ResizeObserver(() => this.resize()).observe(canvas);
    document.fonts?.ready.then(() => { this.backgroundDirty = true; refresh(); });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    if (width === this.width && height === this.height && dpr === this.dpr) return;
    this.dpr = dpr;
    this.width = width;
    this.height = height;
    for (const canvas of [this.canvas, this.field, this.background]) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    this.updateScale();
    this.refresh();
  }

  updateScale() {
    this.cx = this.width * .5;
    this.cy = this.height * (this.width < 540 ? .515 : .51);
    this.pixels = Math.max(8, Math.min(this.cx - 31, this.cy - 39, this.height - this.cy - 30));
    this.scale = this.pixels / this.radius;
    this.geometryDirty = true;
    this.backgroundDirty = true;
  }

  setScene(scene, score, { fit = false, moving = false, sharedStrings = null } = {}) {
    this.scene = scene;
    this.paths = scene.planets.map(planet => ({ planet, el: elements(planet, scene.star) }));
    const fixed = this.paths.filter(({ el }) => el.rate === 0);
    this.fixedPaths = [...new Map(fixed.map(({ el }) => [orbitPathKey(el), el])).values()];
    this.orbitCount = this.fixedPaths.length + this.paths.length - fixed.length;
    this.sharedStrings = sharedStrings;
    this.parts = new Map((scene.voices ?? score?.parts ?? []).map((part, index) => [part.id, PART_COLOURS[index]]));
    this.geometryDirty = true;
    if (fit || !this.hasFit) this.fit();
    if (!moving) this.refresh();
  }

  fit(time = 0) {
    if (!this.scene) return;
    let radius = .65;
    for (const { el } of this.paths) {
      const point = orbitPosition(el, time);
      radius = Math.max(radius, el.rate === 0 ? el.a * (1 + el.e) : Math.hypot(point.x, point.y));
    }
    for (const string of this.scene.strings) {
      radius = Math.max(radius, Math.hypot(string.a.x, string.a.y), Math.hypot(string.b.x, string.b.y));
    }
    this.radius = radius * 1.045;
    this.hasFit = true;
    this.updateScale();
    this.refresh();
  }

  point(point) {
    return { x: this.cx + point.x * this.scale, y: this.cy - point.y * this.scale };
  }

  world(point) {
    return { x: (point.x - this.cx) / this.scale, y: (this.cy - point.y) / this.scale };
  }

  pointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  orbitColor(planet, index) {
    return this.parts.get(planet.voiceId || planet.tintId) ?? PART_COLOURS[index % PART_COLOURS.length];
  }

  backgroundLayer() {
    const ctx = this.background.getContext('2d');
    const { width: w, height: h, dpr, cx, cy, pixels } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // A near-black field with the faint scattered light of the instrument's star.
    const sky = ctx.createRadialGradient(cx, cy, 2, cx, cy, w * .66);
    sky.addColorStop(0, '#122032');
    sky.addColorStop(.49, '#0b1624');
    sky.addColorStop(1, '#09111b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (const [x, y, light, tone] of this.stars) {
      const dist = Math.hypot(x * w - cx, y * h - cy);
      const strength = (light ** 3 * .39 + .05) * (dist < pixels * .90 ? .37 : 1);
      const color = tone > .75 ? 'rgba(248,211,157,' + strength + ')' : 'rgba(138,172,206,' + strength + ')';
      dot(ctx, x * w, y * h, .28 + light ** 3 * (w < 570 ? .51 : .67), color);
    }
    const radius = pixels + 2;
    ctx.lineWidth = 1;
    ctx.strokeStyle = RGB.dimGrid;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    const guides = this.radius > 4 ? 2 : this.radius > 1.4 ? .5 : .25;
    for (let r = guides; r < this.radius - .07; r += guides) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * this.scale, 0, TAU);
      ctx.stroke();
    }
    ctx.strokeStyle = RGB.grid;
    ctx.setLineDash([2, 5]);
    pathBetween(ctx, { x: cx - radius, y: cy }, { x: cx + radius, y: cy });
    ctx.stroke();
    pathBetween(ctx, { x: cx, y: cy - radius }, { x: cx, y: cy + radius });
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = .85;
    for (let i = 0; i < 72; i++) {
      const theta = i * TAU / 72;
      const long = i % 6 === 0;
      const x = Math.cos(theta);
      const y = -Math.sin(theta);
      ctx.strokeStyle = long ? 'rgba(169,185,205,.37)' : 'rgba(140,159,184,.20)';
      pathBetween(ctx, { x: cx + x * radius, y: cy + y * radius },
        { x: cx + x * (radius + (long ? 8 : 3)), y: cy + y * (radius + (long ? 8 : 3)) });
      ctx.stroke();
    }
    ctx.fillStyle = RGB.letters;
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (w >= 480) {
      ctx.fillText('90°', cx, cy - radius - 17);
      ctx.fillText('270°', cx, cy + radius + 16);
      ctx.fillText('0°', cx + radius + 18, cy);
      ctx.fillText('180°', cx - radius - 18, cy);
    }

    const scaleValue = this.radius > 5 ? 2 : this.radius > 2.6 ? 1 : this.radius > 1.05 ? .5 : .25;
    const bar = scaleValue * this.scale;
    const x = w < 550 ? 13 : 24;
    const y = h - (w < 550 ? 15 : 21);
    ctx.strokeStyle = '#a5b3c1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 2);
    ctx.lineTo(x, y + 2);
    ctx.moveTo(x, y);
    ctx.lineTo(x + bar, y);
    ctx.moveTo(x + bar, y - 2);
    ctx.lineTo(x + bar, y + 2);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillText(scaleValue + ' AU', x, y - 10);
    this.backgroundDirty = false;
  }

  line(ctx, string, { intensity = .52, width = 1, color = this.parts.get(string.partId) ?? PART_COLOURS[0], anchor = .47 } = {}) {
    const a = this.point(string.a);
    const b = this.point(string.b);
    ctx.strokeStyle = color;
    ctx.globalAlpha = intensity;
    ctx.lineWidth = width;
    pathBetween(ctx, a, b);
    ctx.stroke();
    ctx.globalAlpha = anchor;
    dot(ctx, a.x, a.y, width > 1.5 ? 2.7 : 1.5, color);
    dot(ctx, b.x, b.y, width > 1.5 ? 2.7 : 1.5, color);
    ctx.globalAlpha = 1;
  }

  geometryLayer() {
    const ctx = this.field.getContext('2d');
    const { width, height, dpr, scale } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const el of this.fixedPaths) {
      const center = this.point(ellipsePoint(el, Math.PI / 2));
      const cx = center.x + el.b * el.sin * scale;
      const cy = center.y + el.b * el.cos * scale;
      ctx.strokeStyle = RGB.faintOrbit;
      ctx.lineWidth = .94;
      ctx.beginPath();
      ctx.ellipse(cx, cy, el.a * scale, el.b * scale, -Math.atan2(el.sin, el.cos), 0, TAU);
      ctx.stroke();
    }
    const opacity = this.scene.strings.length > 70 ? .26 : this.scene.strings.length > 37 ? .40 : .54;
    for (const string of this.scene.strings) {
      const shared = this.sharedStrings?.has(string.id);
      this.line(ctx, string, { intensity: shared ? Math.min(.78, opacity + .21) : opacity,
        width: (shared ? .94 : .55) + Math.min(string.diameter, 1.8) * .42, anchor: shared ? .64 : .48 });
    }
    // The physical star is represented by a marker. Its visual radius is not an AU measurement.
    const { cx, cy } = this;
    const halo = ctx.createRadialGradient(cx, cy, 1, cx, cy, 25);
    halo.addColorStop(0, '#fff8dd');
    halo.addColorStop(.15, '#f5cd84');
    halo.addColorStop(.28, 'rgba(245,172,84,.43)');
    halo.addColorStop(.53, 'rgba(239,175,92,.10)');
    halo.addColorStop(1, 'rgba(242,180,105,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - 26, cy - 26, 52, 52);
    dot(ctx, cx, cy, 5.5, STAR_COLOR);
    dot(ctx, cx - 1, cy - 1, 2.8, '#fff3d0');
    this.geometryDirty = false;
  }

  trail(ctx, el, time, color, selected) {
    const length = Math.min(el.period * .138, 1.25);
    const end = Math.min(time, el.expiry);
    const start = end - length;
    const steps = 22;
    let previous = this.point(orbitPosition(el, el.rate === 0 ? start : Math.max(0, start)));
    ctx.strokeStyle = color;
    ctx.lineWidth = selected ? 2.5 : 1.45;
    ctx.lineCap = 'round';
    for (let i = 1; i <= steps; i++) {
      const t = start + length * i / steps;
      const point = this.point(orbitPosition(el, el.rate === 0 ? t : Math.max(0, t)));
      ctx.globalAlpha = (.05 + .68 * (i / steps) ** 1.6) * (time > el.expiry ? .2 : 1);
      pathBetween(ctx, previous, point);
      ctx.stroke();
      previous = point;
    }
    ctx.globalAlpha = 1;
    ctx.lineCap = 'butt';
  }

  spiralGuide(ctx, el, time, color) {
    const start = Math.max(0, Math.min(el.expiry, time) - el.period * .26);
    const end = Math.min(el.expiry, start + el.period * .97);
    const span = end - start;
    ctx.beginPath();
    for (let j = 0; j <= 96; j++) {
      const p = this.point(orbitPosition(el, start + span * j / 96));
      if (j === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.globalAlpha = .57;
    ctx.strokeStyle = color;
    ctx.lineWidth = .9;
    ctx.setLineDash([3, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  flash(ctx, event, age, solid) {
    const { string, u } = event;
    const a = this.point(string.a);
    const b = this.point(string.b);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy);
    const alpha = Math.max(0, 1 - age / .49);
    const color = this.parts.get(eventPart(event)) ?? PART_COLOURS[0];
    const swing = solid ? 0 : Math.sin(age * 49) * 4.9 * alpha * Math.min(1, length / 65);
    const hit = { x: a.x + u * dx, y: a.y + u * dy };
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha * .90;
    ctx.lineWidth = 1 + alpha * 1.45;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    const bend = { x: hit.x - swing * dy / length, y: hit.y + swing * dx / length };
    ctx.quadraticCurveTo((a.x + bend.x) / 2, (a.y + bend.y) / 2, bend.x, bend.y);
    ctx.quadraticCurveTo((b.x + bend.x) / 2, (b.y + bend.y) / 2, b.x, b.y);
    ctx.stroke();
    const pulse = 4 + (solid ? 1 : 19 * age / .49);
    ctx.globalAlpha = alpha * .43;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(hit.x, hit.y, pulse, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    dot(ctx, hit.x, hit.y, 1.9 + alpha * 1.6, '#fff0c9');
    ctx.globalAlpha = 1;
  }

  draw({ time = 0, hits = [], reduced = false, selected = null, hover = null, editing = false } = {}) {
    if (!this.scene || this.width === 0 || !this.scale) return;
    const ctx = this.ctx;
    this.time = time;
    if (this.backgroundDirty) this.backgroundLayer();
    if (this.geometryDirty) this.geometryLayer();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.background, 0, 0);
    ctx.drawImage(this.field, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const shown = selected?.type === 'string' && editing ? selected : hover?.type === 'string' ? hover : null;
    if (shown) {
      const string = this.scene.strings.find(x => x.id === shown.id);
      if (string) {
        this.line(ctx, string, { intensity: .94, width: 1.85, anchor: .98 });
        if (editing && selected?.id === shown.id) {
          for (const anchor of [string.a, string.b]) {
            const pt = this.point(anchor);
            ctx.strokeStyle = '#fff0d7';
            ctx.lineWidth = 1;
            ctx.strokeRect(pt.x - 4, pt.y - 4, 8, 8);
          }
        }
      }
    }

    for (let index = 0; index < this.paths.length; index++) {
      const { planet, el } = this.paths[index];
      const color = this.orbitColor(planet, index);
      const focused = editing && selected?.id === planet.id;
      if (el.rate !== 0) this.spiralGuide(ctx, el, time, color);
      if (!reduced) this.trail(ctx, el, time, color, focused);
    }
    for (const { event, age } of hits) {
      if (age >= 0 && age < .49) this.flash(ctx, event, age, reduced);
    }
    for (let index = 0; index < this.paths.length; index++) {
      const { planet, el } = this.paths[index];
      const point = this.point(orbitPosition(el, time));
      const color = this.orbitColor(planet, index);
      const focused = editing && selected?.id === planet.id;
      if (focused) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = color;
        ctx.setLineDash([2, 4]);
        pathBetween(ctx, { x: this.cx, y: this.cy }, point);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(point.x, point.y, 10, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = time > el.expiry ? .45 : 1;
      dot(ctx, point.x, point.y, focused ? 6.1 : 4.7, color);
      dot(ctx, point.x - .65, point.y - .65, focused ? 2.4 : 1.8, '#fff3d6');
      ctx.globalAlpha = 1;
      if (focused) this.tag(ctx, planet.name, point, color);
    }
    if (hover?.type === 'string' && !editing) {
      const string = this.scene.strings.find(x => x.id === hover.id);
      if (string) this.tag(ctx, pitchInfo(string, this.scene.star).label, hover.pointer, this.parts.get(string.partId) ?? PART_COLOURS[0]);
    }
  }

  tag(ctx, text, point, color) {
    ctx.font = '12px Inter, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const width = Math.min(ctx.measureText(text).width + 14, this.width - 12);
    const x = clamp(point.x + 11, 6, this.width - width - 6);
    const y = clamp(point.y - 28, 6, this.height - 30);
    ctx.fillStyle = '#121e2c';
    ctx.strokeStyle = '#4c5d6c';
    ctx.lineWidth = 1;
    ctx.fillRect(x, y, width, 23);
    ctx.strokeRect(x, y, width, 23);
    ctx.fillStyle = color;
    ctx.fillText(text, x + 7, y + 12, width - 14);
  }

  hitTest(pointer, editing, selected, touch = false) {
    if (!this.scene || !this.scale) return null;
    if (editing) {
      const string = selected?.type === 'string' && this.scene.strings.find(s => s.id === selected.id);
      if (string) {
        for (const anchor of ['a', 'b']) {
          const position = this.point(string[anchor]);
          if (Math.hypot(pointer.x - position.x, pointer.y - position.y) < (touch ? 19 : 11)) {
            return { type: 'anchor', id: string.id, anchor };
          }
        }
      }
      const planets = this.paths.map(({ planet, el }) => {
        const p = this.point(orbitPosition(el, this.time ?? 0));
        return { type: 'planet', id: planet.id, distance: Math.hypot(p.x - pointer.x, p.y - pointer.y) };
      }).sort((a, b) => a.distance - b.distance);
      if (planets[0]?.distance < (touch ? 20 : 12)) return planets[0];
    }
    let best = null;
    let distance = touch ? 12 : 7;
    for (const s of this.scene.strings) {
      const hit = rangeDistance(pointer, this.point(s.a), this.point(s.b));
      if (hit.distance < distance && segmentGeometry(s).length >= .002) {
        distance = hit.distance;
        best = { type: 'string', id: s.id, u: hit.u, pointer };
      }
    }
    return best;
  }
}
