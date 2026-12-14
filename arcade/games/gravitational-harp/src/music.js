import { clamp, segmentGeometry } from './orbits.js';

const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const MATERIALS = Object.freeze({ nylon: 1150, steel: 7850 });
export const SOUNDS = ['harp', 'music box', 'felt'];
export const PART_COLOURS = ['#eec789', '#9bc8c5', '#d8abd0', '#b3c8a0'];
export const METERS = Object.freeze({
  '2/4': { beats: 2, pulse: 'quarter' },
  '3/4': { beats: 3, pulse: 'quarter' },
  '4/4': { beats: 4, pulse: 'quarter' },
  '5/4': { beats: 5, pulse: 'quarter' },
  '6/8': { beats: 2, pulse: 'dotted quarter' },
});
export const MIDI_MIN = 33;
export const MIDI_MAX = 93;
export const MAX_NOTES = 512;
export const MAX_STRINGS = MAX_NOTES;
export const MAX_PLANETS = 16;
export const TENSION_MIN = 1e-14;
export const TENSION_MAX = 1e11;

export const midiFrequency = midi => 440 * 2 ** ((midi - 69) / 12);
export const frequencyMidi = frequency => 69 + 12 * Math.log2(frequency / 440);
export const noteLabel = (midi, flats = false) =>
  (flats ? FLATS : SHARPS)[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
export const isBlack = midi => [1, 3, 6, 8, 10].includes(midi % 12);

export function parseNote(text) {
  if (typeof text !== 'string') return NaN;
  const match = /^([a-g])([#♯b♭]?)(-?\d)$/i.exec(text.trim());
  if (!match) return NaN;
  const [, letter, accidental, octave] = match;
  const offset = accidental ? ('#♯'.includes(accidental) ? 1 : -1) : 0;
  return 12 * (Number(octave) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter.toUpperCase()] + offset;
}

export const linearDensity = (diameter, material) => MATERIALS[material] * Math.PI * (diameter / 2000) ** 2;
export const stringLength = (string, star) => segmentGeometry(string).length * star.metresPerUnit;

export function stringFrequency(string, star) {
  return Math.sqrt(string.tension / linearDensity(string.diameter, string.material)) / (2 * stringLength(string, star));
}

export function tunedTension(string, star, midi) {
  return linearDensity(string.diameter, string.material) * (2 * stringLength(string, star) * midiFrequency(midi)) ** 2;
}

export function pitchInfo(string, star) {
  const frequency = stringFrequency(string, star);
  const exact = frequencyMidi(frequency);
  const midi = Math.round(exact);
  return { frequency, midi, cents: (exact - midi) * 100, label: noteLabel(midi) };
}

export function tunedString(string, star, midi = string.midi) {
  return { ...string, midi, tension: tunedTension(string, star, midi) };
}

export function makeAcousticString(string, star, midi) {
  const speed = 2 * stringLength(string, star) * midiFrequency(midi);
  const diameter = clamp(2000 * Math.sqrt(15 / (Math.PI * MATERIALS.nylon * speed ** 2)), 0.22, 1.5);
  return tunedString({ ...string, diameter, material: 'nylon', tuningLocked: true }, star, midi);
}

export const stepsPerBar = score => METERS[score.meter].beats * score.division;
export const loopTicks = score => stepsPerBar(score) * score.bars;
export const tickSeconds = score => 60 / (score.bpm * score.division);
export const loopSeconds = score => loopTicks(score) * tickSeconds(score);
