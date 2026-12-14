import { parseNote, stepsPerBar } from './music.js';
import { CHRISTMAS_PRESETS } from './christmas.js';
import { PARTY_PRESETS } from './party.js';

function part(id, name, sound, volume, bars, size) {
  return { id, name, sound, volume, muted: false, notes: bars.flatMap((bar, index) =>
    bar.flatMap(([step, ...pitches]) => pitches.map(pitch => ({ step: index * size + step, midi: parseNote(pitch) })))) };
}

const firstLightMelody = [
  [[0, 'D5'], [2, 'F5'], [3, 'A5'], [4, 'E5']],
  [[0, 'C5'], [2, 'E5'], [5, 'G5']],
  [[0, 'G5'], [2, 'E5'], [4, 'D5']],
  [[0, 'B4'], [2, 'D5'], [3, 'G5']],
  [[0, 'A5'], [2, 'D6'], [4, 'C6']],
  [[0, 'B5'], [2, 'A5'], [4, 'E5']],
  [[0, 'G5'], [2, 'E5'], [3, 'D5'], [4, 'C5']],
  [[0, 'B4'], [2, 'G4'], [4, 'A4'], [5, 'C5']],
];
const firstLightBass = [
  [[0, 'D3'], [2, 'A3'], [4, 'F4']],
  [[0, 'A2'], [2, 'E3'], [4, 'G3']],
  [[0, 'C3'], [2, 'G3'], [4, 'E4']],
  [[0, 'G2'], [2, 'D3'], [4, 'B3']],
];

const jacques = [
  [[0, 'C5'], [2, 'D5'], [4, 'E5'], [6, 'C5']],
  [[0, 'C5'], [2, 'D5'], [4, 'E5'], [6, 'C5']],
  [[0, 'E5'], [2, 'F5'], [4, 'G5']],
  [[0, 'E5'], [2, 'F5'], [4, 'G5']],
  [[0, 'G5'], [1, 'A5'], [2, 'G5'], [3, 'F5'], [4, 'E5'], [6, 'C5']],
  [[0, 'G5'], [1, 'A5'], [2, 'G5'], [3, 'F5'], [4, 'E5'], [6, 'C5']],
  [[0, 'C5'], [2, 'G4'], [4, 'C5']],
  [[0, 'C5'], [2, 'G4'], [4, 'C5']],
];
const rotate = (bars, delay) => [...bars.slice(-delay), ...bars.slice(0, -delay)];

const pachelbelBass = [
  [[0, 'D3'], [4, 'A2']], [[0, 'B2'], [4, 'F♯3']],
  [[0, 'G3'], [4, 'D3']], [[0, 'G2'], [4, 'A2']],
];
const pachelbelTreble = [
  [[0, 'F♯5'], [4, 'E5']], [[0, 'D5'], [4, 'C♯5']],
  [[0, 'B4'], [4, 'A4']], [[0, 'B4'], [4, 'C♯5']],
  [[0, 'D5'], [2, 'F♯5'], [4, 'E5'], [6, 'A5']],
  [[0, 'F♯5'], [2, 'D6'], [4, 'C♯6'], [6, 'F♯5']],
  [[0, 'G5'], [2, 'B5'], [4, 'A5'], [6, 'F♯5']],
  [[0, 'G5'], [2, 'D5'], [4, 'E5'], [6, 'C♯5']],
];

const odePhrase = [
  [[0, 'E5'], [2, 'E5'], [4, 'F5'], [6, 'G5']],
  [[0, 'G5'], [2, 'F5'], [4, 'E5'], [6, 'D5']],
  [[0, 'C5'], [2, 'C5'], [4, 'D5'], [6, 'E5']],
];
const odeHarmony = [
  [[0, 'C3'], [4, 'G3']], [[0, 'E3'], [4, 'G3']],
  [[0, 'A3'], [4, 'F3']], [[0, 'G3'], [4, 'B3']],
  [[0, 'C3'], [4, 'G3']], [[0, 'E3'], [4, 'G3']],
  [[0, 'A3'], [4, 'F3']], [[0, 'G3'], [4, 'C3']],
];

const sakura = [
  [[0, 'A4'], [2, 'A4'], [4, 'B4']], [[0, 'A4'], [2, 'A4'], [4, 'B4']],
  [[0, 'A4'], [2, 'B4'], [4, 'C5'], [6, 'B4']], [[0, 'A4'], [3, 'B4'], [4, 'A4'], [6, 'F4']],
  [[0, 'E4'], [2, 'C4'], [4, 'E4'], [6, 'F4']], [[0, 'E4'], [2, 'E4'], [4, 'C4'], [6, 'B3']],
  [[0, 'A4'], [2, 'A4'], [4, 'B4']], [[0, 'A4'], [2, 'F4'], [4, 'E4']],
];

export const PRESETS = [
  { id: 'first-light', title: 'First Light', credit: 'Original miniature', bpm: 104, meter: '3/4', bars: 8, division: 2,
    description: 'A D Dorian melody over a four-bar ostinato.',
    parts: [
      part('lead', 'Melody', 'music box', .84, firstLightMelody, 6),
      part('bass', 'Ostinato', 'harp', .68, [...firstLightBass, ...firstLightBass], 6),
    ] },
  { id: 'frere-jacques', title: 'Frère Jacques', credit: 'Traditional French round', bpm: 112, meter: '4/4', bars: 8, division: 2,
    description: 'Three planets share the same strings, two bars apart.',
    parts: [
      part('lead', 'First voice', 'music box', .78, jacques, 8),
      part('second', 'Second voice', 'music box', .60, rotate(jacques, 2), 8),
      part('third', 'Third voice', 'music box', .48, rotate(jacques, 4), 8),
    ] },
  { id: 'canon-in-d', title: 'Canon in D', credit: 'Johann Pachelbel', bpm: 100, meter: '4/4', bars: 8, division: 2,
    description: 'Pachelbel’s ground bass under a short violin-inspired variation.',
    parts: [
      part('lead', 'Upper voice', 'harp', .86, pachelbelTreble, 8),
      part('bass', 'Ground bass', 'felt', .70, [...pachelbelBass, ...pachelbelBass], 8),
    ] },
  { id: 'sakura', title: 'Sakura Sakura', credit: 'Traditional Japanese melody', bpm: 88, meter: '4/4', bars: 8, division: 2,
    description: 'A koto-inspired setting of the opening strain with an adapted ending.',
    parts: [
      part('lead', 'Melody', 'harp', .91, sakura, 8),
      part('bass', 'Drone', 'felt', .55, Array.from({ length: 8 }, (_, i) =>
        i % 2 ? [[0, 'E3']] : [[0, 'A2'], [4, 'E3']]), 8),
    ] },
  { id: 'ode-to-joy', title: 'Ode to Joy', credit: 'Ludwig van Beethoven', bpm: 103, meter: '4/4', bars: 8, division: 2,
    description: 'The opening theme, transposed to C major and arranged for two parts.',
    parts: [
      part('lead', 'Melody', 'music box', .86, [
        ...odePhrase, [[0, 'E5'], [3, 'D5'], [4, 'D5']],
        ...odePhrase, [[0, 'D5'], [3, 'C5'], [4, 'C5']],
      ], 8),
      part('bass', 'Counterline', 'harp', .60, odeHarmony, 8),
    ] },
  ...CHRISTMAS_PRESETS,
  ...PARTY_PRESETS,
];

export function presetScore(preset = PRESETS[0]) {
  const { id, title, bpm, meter, bars, division, parts } = preset;
  return { title, bpm, meter, bars, division, parts: structuredClone(parts), layout: 'auto', preset: id };
}

export function emptyScore() {
  return { title: 'Untitled score', bpm: 100, meter: '4/4', bars: 4, division: 2, layout: 'auto', preset: null,
    parts: [{ id: 'part-1', name: 'Melody', sound: 'harp', volume: .8, muted: false, notes: [] }] };
}

export function changeGrid(score, changes) {
  const updated = { ...score, ...changes };
  const oldBar = stepsPerBar(score);
  const newBar = stepsPerBar(updated);
  let removed = 0;
  updated.parts = score.parts.map(track => {
    const occupied = new Set();
    const notes = [];
    for (const { step, midi } of track.notes) {
      const bar = Math.floor(step / oldBar);
      const pos = Math.round((step % oldBar) * updated.division / score.division);
      const target = bar * newBar + pos;
      const key = target * 128 + midi;
      if (bar >= updated.bars || pos >= newBar || occupied.has(key)) { removed++; continue; }
      occupied.add(key);
      notes.push({ step: target, midi });
    }
    return { ...track, notes };
  });
  return { score: updated, removed };
}
