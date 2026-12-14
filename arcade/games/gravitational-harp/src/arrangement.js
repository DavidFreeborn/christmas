import { MIDI_MIN, MIDI_MAX, loopTicks, parseNote, stepsPerBar } from './music.js';

export const repeatPhrase = (phrase, count) => Array(count).fill(phrase).join(' | ');

// Tune lines encode sequential attacks and rests. Lengths after a colon are
// in quarter notes. Bar lines and line breaks make the source easier to read.
function duration(token = '1') {
  const [numerator, denominator = 1] = token.split('/').map(Number);
  return numerator / denominator;
}

function tune(text, tick, span, { octave = 0, pickup = 0 } = {}) {
  let position = 0;
  const notes = [];
  for (const event of text.trim().split(/[\s|]+/)) {
    if (!event) continue;
    const [pitches, length] = event.split(':');
    const beatLength = duration(length);
    if (!(beatLength > 0) || (position + beatLength) * tick > span + 1e-8) {
      throw new Error('Tune extends beyond its loop.');
    }
    if (pitches !== '_') {
      const raw = position * tick;
      const at = Math.round(raw);
      if (at >= span || Math.abs(raw - at) > 1e-8) throw new Error('Tune has an off-grid onset.');
      const step = (at - Math.round(pickup * tick) + span) % span;
      for (const pitch of pitches.split('+')) {
        const midi = parseNote(pitch) + octave * 12;
        if (!Number.isInteger(midi) || midi < MIDI_MIN || midi > MIDI_MAX) {
          throw new Error('Tune pitch out of range: ' + pitch);
        }
        notes.push({ step, midi });
      }
    }
    position += beatLength;
  }
  return notes.sort((a, b) => a.step - b.step || a.midi - b.midi);
}

const PATTERNS = {
  arpeggio: [[0, [0]], [1 / 6, [1]], [1 / 2, [2]], [2 / 3, [3]]],
  dance: [[0, [0]], [1 / 4, [1]], [1 / 2, [3]], [3 / 4, [1, 2]]],
  drone: [[0, [0, 1]], [1 / 2, [1]]],
  bells: [[0, [0]], [1 / 2, [1, 2]], [5 / 6, [3]]],
  sparse: [[0, [0]], [1 / 2, [1, 2]]],
  waltz: [[0, [0]], [1 / 3, [1, 2]], [2 / 3, [1, 2]]],
  march: [[0, [0]], [1 / 2, [1]], [3 / 4, [2]]],
  pulse: [[0, [0]]],
  stride: [[0, [0]], [1 / 2, [1]]],
  backbeat: [[1 / 4, [1, 2]], [3 / 4, [1, 2]]],
  polka: [[0, [0]], [1 / 2, [1, 2]]],
  drive: [[0, [0]], [1 / 6, [3]], [1 / 3, [1, 2]], [1 / 2, [0]], [5 / 6, [1, 2]]],
};

function chordPitches(name) {
  const [, root, kind = '', inversion] = /^([A-G][#b]?)(m|7|5)?(?:\/([A-G][#b]?))?$/.exec(name) ?? [];
  if (!root) throw new Error('Unknown chord: ' + name);
  const low = pitch => {
    const midi = parseNote(pitch + '3');
    return midi > 53 ? midi - 12 : midi;
  };
  const basis = low(root);
  const third = kind === 'm' ? 3 : 4;
  const colour = kind === '7' ? 10 : 12;
  return [inversion ? low(inversion) : basis, basis + 7, basis + (kind === '5' ? 12 : third + 12), basis + colour];
}

function accompaniment(score, harmony, pattern) {
  const chords = harmony.trim().split(/\s+/);
  if (chords.length !== score.bars) throw new Error('Harmony must cover one loop.');
  const size = stepsPerBar(score);
  const notes = new Map();
  for (let bar = 0; bar < score.bars; bar++) {
    const segments = chords[bar].split(':');
    segments.forEach((chord, index) => {
      if (chord === '_') return;
      const pitches = chordPitches(chord);
      const a = Math.round(index / segments.length * size);
      const b = Math.round((index + 1) / segments.length * size);
      for (const [phase, keys] of PATTERNS[pattern]) {
        const step = bar * size + a + Math.min(b - a - 1, Math.floor(phase * (b - a) + 1e-9));
        for (const key of keys) {
          const midi = pitches[key];
          notes.set(step * 128 + midi, { step, midi });
        }
      }
    });
  }
  return [...notes.values()].sort((a, b) => a.step - b.step || a.midi - b.midi);
}

export function arrangeTune(options, collection) {
  const { id, title, credit, description, source, melody, harmony, meter = '4/4', division = 2, bpm, bars,
    quarterUnits = meter === '6/8' ? 1.5 : 1, pickup = 0, octave = 0, echo, counter, voices = [],
    pattern = 'arpeggio', leadSound = 'music box', supportSound = 'felt',
    leadName = 'Melody', supportName = 'Bass', leadLevel = .84, supportLevel = .52 } = options;
  const score = { id, title, credit, description, source, meter, division, bpm, bars, collection };
  const span = loopTicks(score);
  const tick = division / quarterUnits;
  const part = (id, name, sound, volume, notes) => ({ id, name, sound, volume, muted: false, notes });
  const lead = tune(melody, tick, span, { octave, pickup });
  score.parts = [part('melody', leadName, leadSound, leadLevel, lead)];
  const innerVoices = counter ? [{ ...counter, id: 'counterpoint' }, ...voices] : voices;
  for (const { id, name, notes, sound = 'harp', volume = .56 } of innerVoices) {
    score.parts.push(part(id, name, sound, volume, tune(notes, tick, span)));
  }
  if (echo) {
    echo.forEach((delay, index) => {
      const notes = lead.map(note => ({ ...note, step: (note.step + delay * stepsPerBar(score)) % span }));
      notes.sort((a, b) => a.step - b.step || a.midi - b.midi);
      score.parts.push(part('entry-' + (index + 2), 'Entry ' + (index + 2), leadSound, .68 - index * .12, notes));
    });
  }
  if (harmony) score.parts.push(part('bass', supportName, supportSound, supportLevel, accompaniment(score, harmony, pattern)));
  return score;
}
