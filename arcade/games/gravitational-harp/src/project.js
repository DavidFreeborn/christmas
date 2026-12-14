import { compileScore, verifyScore } from './compiler.js';
import { presetScore, PRESETS } from './presets.js';
import { MATERIALS, SOUNDS, METERS, MIDI_MIN, MIDI_MAX, MAX_NOTES, MAX_PLANETS, MAX_STRINGS,
  loopTicks, makeAcousticString, stringFrequency, TENSION_MIN, TENSION_MAX } from './music.js';
import { MAX_YEAR_SECONDS, segmentGeometry } from './orbits.js';

export const FORMAT = 'gravitational-harp';
export const VERSION = 1;
export const STORAGE = FORMAT + '/project/v1';
export const PREFS = FORMAT + '/preferences/v1';
export const PROJECT_LIMIT = 1_500_000;
export const ORBIT_KINDS = ['circle', 'ellipse', 'spiral'];
export const DIVISIONS = [1, 2, 3, 4, 6];
export const LAYOUTS = ['auto', 'single', 'layers'];

const fail = name => { throw new Error('Invalid ' + name + ' in this project.'); };
const object = (value, name) => value && typeof value === 'object' && !Array.isArray(value) ? value : fail(name);
const number = (value, min, max, name) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
  ? value : fail(name);
const integer = (value, min, max, name) => Number.isInteger(value) ? number(value, min, max, name) : fail(name);
const bool = (value, name) => typeof value === 'boolean' ? value : fail(name);
const token = (value, allowed, name) => allowed.includes(value) ? value : fail(name);
const label = (value, name) => typeof value === 'string' && value.trim() && value.length <= 64 ? value.trim() : fail(name);
const id = (value, name) => typeof value === 'string' && /^[\w-]{1,48}$/.test(value) ? value : fail(name);
const array = (value, lo, hi, name) => Array.isArray(value) && value.length >= lo && value.length <= hi ? value : fail(name);
const distinct = (list, key, name) => new Set(list.map(key)).size === list.length ? list : fail(name);
const optionalId = (value, name) => value == null ? undefined : id(value, name);

export function checkScore(input) {
  const s = object(input, 'score');
  const score = {
    title: label(s.title, 'score title'),
    bpm: integer(s.bpm, 30, 240, 'tempo'),
    meter: token(s.meter, Object.keys(METERS), 'metre'),
    bars: integer(s.bars, 1, 16, 'bars'),
    division: token(s.division, DIVISIONS, 'subdivision'),
    layout: token(s.layout, LAYOUTS, 'layout'),
    preset: s.preset == null ? null : token(s.preset, PRESETS.map(preset => preset.id), 'preset'),
  };
  const ticks = loopTicks(score);
  score.parts = distinct(array(s.parts, 1, 4, 'parts').map(item => {
    const p = object(item, 'part');
    const notes = array(p.notes, 0, MAX_NOTES, 'notes').map(item => {
      const n = object(item, 'note');
      return { step: integer(n.step, 0, ticks - 1, 'note position'), midi: integer(n.midi, MIDI_MIN, MIDI_MAX, 'pitch') };
    });
    distinct(notes, note => note.step * 128 + note.midi, 'duplicate notes in a part');
    notes.sort((a, b) => a.step - b.step || a.midi - b.midi);
    return { id: id(p.id, 'part ID'), name: label(p.name, 'part name'), sound: token(p.sound, SOUNDS, 'sound'),
      volume: number(p.volume, .05, 1, 'part volume'), muted: bool(p.muted, 'part mute setting'), notes };
  }), part => part.id, 'duplicate part IDs');
  if (score.parts.reduce((count, part) => count + part.notes.length, 0) > MAX_NOTES) fail('number of notes');
  return score;
}

function checkStar(input) {
  const s = object(input, 'star');
  return { mass: number(s.mass, .05, 30, 'stellar mass'),
    yearSeconds: number(s.yearSeconds, .001, MAX_YEAR_SECONDS, 'time scale'),
    metresPerUnit: number(s.metresPerUnit, .001, 6, 'acoustic scale') };
}

function checkPlanet(input) {
  const p = object(input, 'planet');
  return { id: id(p.id, 'planet ID'), name: label(p.name, 'planet name'),
    kind: token(p.kind, ORBIT_KINDS, 'orbit'), a: number(p.a, .12, 6, 'semi-major axis'),
    e: number(p.e, 0, .88, 'eccentricity'), rotation: number(p.rotation, 0, 360, 'periapsis angle'),
    phase: number(p.phase, 0, 360, 'starting phase'), direction: token(p.direction, [1, -1], 'orbital direction'),
    drift: number(p.drift, -.055, .055, 'spiral rate'), voiceId: optionalId(p.voiceId, 'planet voice'),
    tintId: optionalId(p.tintId, 'planet colour part') };
}

function checkPoint(input) {
  const p = object(input, 'anchor');
  return { x: number(p.x, -10, 10, 'anchor x'), y: number(p.y, -10, 10, 'anchor y') };
}

function checkString(input) {
  const s = object(input, 'string');
  const string = { id: id(s.id, 'string ID'), a: checkPoint(s.a), b: checkPoint(s.b),
    partId: optionalId(s.partId, 'string part'), sound: token(s.sound, SOUNDS, 'sound'),
    midi: integer(s.midi, MIDI_MIN, MIDI_MAX, 'tuning note'), material: token(s.material, Object.keys(MATERIALS), 'material'),
    diameter: number(s.diameter, .08, 4, 'string diameter'), tension: number(s.tension, TENSION_MIN, TENSION_MAX, 'tension'),
    tuningLocked: bool(s.tuningLocked, 'tuning lock') };
  if (segmentGeometry(string).length < .002) fail('string length');
  return string;
}

export function checkProject(input) {
  const p = object(input, 'project');
  if (p.format !== FORMAT || p.version !== VERSION) throw new Error('Choose a Gravitational Harp JSON project (version 1).');
  const s = object(p.scene, 'system');
  const scene = { star: checkStar(s.star),
    planets: distinct(array(s.planets, 0, MAX_PLANETS, 'planets').map(checkPlanet), planet => planet.id, 'duplicate planet IDs'),
    strings: distinct(array(s.strings, 0, MAX_STRINGS, 'strings').map(checkString), string => string.id, 'duplicate string IDs'),
    voices: distinct(array(s.voices ?? [], 0, 4, 'system voices').map(input => {
      const v = object(input, 'system voice');
      return { id: id(v.id, 'voice ID'), name: label(v.name, 'voice name'),
        volume: number(v.volume, .05, 1, 'voice level'), muted: bool(v.muted, 'voice mute setting') };
    }), voice => voice.id, 'duplicate voice IDs') };
  for (const string of scene.strings) {
    if (!Number.isFinite(stringFrequency(string, scene.star))) fail('pitch');
  }
  const score = checkScore(p.score);
  const builtScore = p.builtScore === null ? null : checkScore(p.builtScore);
  if (builtScore) {
    if (!verifyScore(scene, builtScore)) fail('verified score geometry');
    const voiceMetadata = builtScore.parts.map(({ id, name, volume, muted }) => ({ id, name, volume, muted }));
    if (s.voices !== undefined && JSON.stringify(scene.voices) !== JSON.stringify(voiceMetadata)) fail('verified score voices');
    scene.voices = voiceMetadata;
  }
  return { format: FORMAT, version: VERSION, scene, score, builtScore };
}

export function projectForScore(score, plan = compileScore(score)) {
  return { format: FORMAT, version: VERSION, scene: plan.scene, score, builtScore: structuredClone(score) };
}

export function readProject(raw) {
  if (typeof raw !== 'string' || raw.length > PROJECT_LIMIT) throw new Error('This project is too large to open.');
  let value;
  try { value = JSON.parse(raw); }
  catch { throw new Error('The selected file is not valid JSON.'); }
  return checkProject(value);
}

export function firstProject() {
  return projectForScore(presetScore());
}

export function newId(prefix) {
  return prefix + '-' + (globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2));
}

export function orbitStudy() {
  const star = { mass: 1, yearSeconds: 6.8, metresPerUnit: .16 };
  const planet = (i, name, kind, a, phase, direction) => ({ id: 'planet-' + i, name, kind, a, phase, direction,
    e: .49, rotation: 28, drift: -.018 });
  const planets = [planet(1, 'Selene', 'ellipse', .91, 305, 1),
    { ...planet(2, 'Aster', 'ellipse', 1.43, 112, -1), e: .34, rotation: 132 },
    planet(3, 'Iris', 'spiral', 1.84, 73, 1)];
  const bridge = [
    [[-.22, .54], [1.88, .92], 69], [[-.35, .51], [-1.89, 1.12], 64], [[.27, .33], [.61, 1.77], 72],
    [[-.23, -.42], [-1.79, -.58], 62], [[.25, -.59], [.44, -1.88], 65], [[.54, -.38], [1.88, -1.14], 76],
    [[-.47, -.55], [-1.09, 1.47], 57], [[.62, .29], [1.45, -.73], 67],
  ];
  const strings = bridge.map(([[ax, ay], [bx, by], midi], i) =>
    makeAcousticString({ id: 'string-' + i, a: { x: ax, y: ay }, b: { x: bx, y: by },
      sound: i % 3 ? 'harp' : 'felt' }, star, midi));
  return { star, planets, strings, voices: [] };
}
