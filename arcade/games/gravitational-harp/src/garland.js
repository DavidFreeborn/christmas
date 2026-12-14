const FIR = [
  ['#243e30', '#43634b'],
  ['#34513c', '#5f8561'],
  ['#355542', '#809979'],
  ['#3b654a', '#a0af90'],
];

const GLASS = [
  ['#ffcfb5', '#c84d50', '#5e202d', '#f6ca9a'],
  ['#ffedba', '#d29749', '#755029', '#fff1d2'],
  ['#d0eed5', '#498874', '#224639', '#e6dda5'],
  ['#fff9dd', '#c8ae83', '#745349', '#fff8dd'],
];

const LIGHTS = [
  ['#fff0bc', '#eac380', 'rgba(247,189,99,.38)'],
  ['#ffcab2', '#ef8c79', 'rgba(230,94,81,.29)'],
  ['#e7ffd9', '#a9d3a4', 'rgba(152,226,153,.26)'],
  ['#f1fbff', '#b5daed', 'rgba(141,191,221,.23)'],
];

function firSprig(ctx, x, y, length, angle, direction, tone) {
  const bend = length * .12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction, 1);
  ctx.rotate(angle);
  ctx.strokeStyle = '#657358';
  ctx.lineWidth = Math.max(.58, length * .034);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * .56, bend * 2, length, 0);
  ctx.stroke();

  ctx.lineWidth = Math.max(.48, length * .026);
  for (const side of [1, -1]) {
    ctx.strokeStyle = FIR[tone][side > 0 ? 0 : 1];
    ctx.beginPath();
    for (let i = 1; i <= 11; i++) {
      const t = i / 12;
      const sx = t * length;
      const sy = 4 * bend * t * (1 - t);
      const needle = (.31 - .21 * t) * length;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx - needle * .2, sy + side * needle * .6, sx - needle * .88, sy + side * needle);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function glow(ctx, x, y, radius, colour) {
  const fade = ctx.createRadialGradient(x, y, 0, x, y, radius);
  fade.addColorStop(0, colour);
  fade.addColorStop(1, 'transparent');
  ctx.fillStyle = fade;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function hanger(ctx, x, from, to, scale) {
  ctx.strokeStyle = '#9a8866';
  ctx.lineWidth = Math.max(.55, scale * .75);
  ctx.beginPath();
  ctx.moveTo(x, from);
  ctx.lineTo(x, to);
  ctx.stroke();
}

function glassBall(ctx, x, y, radius, palette) {
  const [sheen, colour, shade, stripe] = palette;
  const paint = ctx.createRadialGradient(x - radius * .42, y - radius * .53, 0, x, y, radius * 1.1);
  paint.addColorStop(0, sheen);
  paint.addColorStop(.35, colour);
  paint.addColorStop(1, shade);
  ctx.fillStyle = '#b49a68';
  ctx.fillRect(x - radius * .32, y - radius * 1.21, radius * .64, radius * .31);
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.ellipse(x, y, radius, radius * .98, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = stripe;
  ctx.lineWidth = Math.max(.45, radius * .10);
  for (const shift of [.03, .26]) {
    ctx.beginPath();
    ctx.ellipse(x, y + radius * shift, radius * .94, radius * .19, -.16, .25, Math.PI - .03);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff8dfb3';
  ctx.beginPath();
  ctx.ellipse(x - radius * .38, y - radius * .41, radius * .12, radius * .23, .58, 0, Math.PI * 2);
  ctx.fill();
}

function goldStar(ctx, x, y, radius) {
  const gold = ctx.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
  gold.addColorStop(0, '#fff3c2');
  gold.addColorStop(.43, '#eac17a');
  gold.addColorStop(1, '#9e692f');
  ctx.fillStyle = gold;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? radius : radius * .46;
    ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff1bdab';
  ctx.lineWidth = Math.max(.55, radius * .07);
  ctx.stroke();
}

function velvetBow(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const red = ctx.createLinearGradient(0, -5, 0, 9);
  red.addColorStop(0, '#d17570');
  red.addColorStop(.47, '#a43f44');
  red.addColorStop(1, '#6e2939');
  ctx.fillStyle = '#87343f';
  ctx.beginPath();
  ctx.moveTo(-3, 2);
  ctx.lineTo(-9, 14);
  ctx.lineTo(-4, 12);
  ctx.lineTo(-2, 14);
  ctx.lineTo(1, 3);
  ctx.lineTo(5, 15);
  ctx.lineTo(7, 12);
  ctx.lineTo(11, 13);
  ctx.lineTo(4, 2);
  ctx.fill();
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-18, -14, -19, 12, 0, 3);
  ctx.bezierCurveTo(19, 12, 18, -14, 0, 0);
  ctx.fill();
  ctx.fillStyle = '#b65657';
  ctx.fillRect(-2.5, -.3, 5, 4.8);
  ctx.restore();
}

function drawGarland(ctx, width, height) {
  const unit = Math.min(1.08, height / 45);
  const swags = Math.max(1, Math.round(width / 220));
  const span = width / swags;
  const baseline = height * .22;
  const dip = height * .15;
  const boughY = x => {
    const t = (x % span) / span;
    return baseline + 4 * dip * t * (1 - t);
  };
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#263f31';
  ctx.lineWidth = height * .095;
  ctx.beginPath();
  ctx.moveTo(0, baseline);
  for (let i = 0; i < swags; i++) {
    ctx.quadraticCurveTo((i + .5) * span, baseline + 2 * dip, (i + 1) * span, baseline);
  }
  ctx.stroke();

  let seed = 772913;
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0, x = 0; x < width; x += Math.max(7, 12 * unit), i++) {
    const y = boughY(x) + (next() - .5) * height * .20;
    const angle = -.85 + next() * 1.54;
    firSprig(ctx, x, y, (19 + 20 * next()) * unit, angle, i % 2 === 0 ? -1 : 1, Math.floor(next() * FIR.length));
  }

  const ornaments = Math.max(2, Math.round(width / 171));
  for (let i = 0; i < ornaments; i++) {
    const x = (i + .5) * width / ornaments;
    // Leave the centre free for the gold star.
    if (Math.abs(x - width * .5) < 26 * unit) continue;
    const radius = (7.3 + i % 3 * .7) * unit;
    const y = height * (.72 + i % 2 * .036);
    hanger(ctx, x, boughY(x) - .5, y - radius, unit);
    glassBall(ctx, x, y, radius, GLASS[i % GLASS.length]);
  }
  const centre = width * .5;
  const starY = height * .70;
  const starRadius = height * .26;
  hanger(ctx, centre, boughY(centre) - 2 * unit, starY - starRadius, unit);
  glow(ctx, centre, starY, height * .36, 'rgba(225,175,88,.23)');
  goldStar(ctx, centre, starY, starRadius);

  const bulbs = Math.max(4, Math.round(width / 33));
  const colours = [0, 1, 0, 2, 0, 3, 1, 0, 2];
  for (let i = 0; i < bulbs; i++) {
    const x = (i + .5) * width / bulbs;
    const y = boughY(x) + (3 + i % 3 * 1.35) * unit;
    const [glint, glass, halo] = LIGHTS[colours[i % colours.length]];
    glow(ctx, x, y, 7.8 * unit, halo);
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.ellipse(x, y, 2.05 * unit, 2.8 * unit, (i % 3 - 1) * .3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = glint;
    ctx.beginPath();
    ctx.arc(x - .45 * unit, y - .47 * unit, .90 * unit, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const x of [24 * unit, width - 24 * unit]) velvetBow(ctx, x, boughY(x) - 1, unit);
}

export function observeGarland(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    drawGarland(ctx, width, height);
  }).observe(canvas);
}
