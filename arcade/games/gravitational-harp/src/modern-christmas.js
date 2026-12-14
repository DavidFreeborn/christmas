import { arrangeTune, repeatPhrase } from './arrangement.js';

const attribution = { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' };
const noncommercial = { label: 'CC BY-NC 3.0', url: 'https://creativecommons.org/licenses/by-nc/3.0/' };
const voice = (id, name, sound, volume, notes) => ({ id, name, sound, volume, notes });
const measures = bars => bars.join(' | ');

function arrangement(licence, options) {
  return { ...arrangeTune(options, 'party'), licence };
}

// Jonathan Coulton, Chiron Beta Prime (2006). CC BY-NC 3.0.
// jonathancoulton.com/faq/ and /2006/02/17/thing-a-week-21-chiron-beta-prime/
// The chorus is transcribed from the studio recording, quantised and voiced an octave higher.
const chironChords = [
  ['A2', 'E3', 'C#4+E4'], ['A2', 'F3', 'C#4+F4'], ['A2', 'F#3', 'F#3+C#4'],
  ['A2', 'E3', 'G3+C#4'], ['D3', 'A2', 'F#3+C#4'], ['D3', 'A2', 'F#3+C#4'],
  ['F#2', 'C#3', 'A3+C#4'], ['B2', 'F#3', 'A3+D#4'], ['E2', 'B2', 'G#3+B3'],
  ['D3', 'A2', 'F#3+A3'], ['D3', 'A2', 'F3+B3'], ['A2', 'E3', 'C#4+E4'],
];
const chiron = arrangement(noncommercial, {
  id: 'chiron-beta-prime',
  title: 'Chiron Beta Prime',
  credit: 'Jonathan Coulton · 2006',
  description: 'A Christmas chorus from a colony on an asteroid, with bright bells and an offbeat harp.',
  source: 'https://www.jonathancoulton.com/2006/02/17/thing-a-week-21-chiron-beta-prime/',
  bpm: 140,
  bars: 12,
  division: 4,
  octave: 1,
  leadName: 'Chorus',
  leadLevel: .82,
  melody: `A3:1/2 B3:1/2 C#4:3/4 A3:3/4 _:3/2 |
    _:1 C#4:1/4 D4 C#4 B3:1/2 _:1/4 | C#4:3/2 _:5/2 |
    B3:1/2 C#4 D4:3/4 C#4 B3:1/4 A3:1/2 | C#4:9/4 B3:1/4 A3:3/2 |
    C#4 B3:1/2 A3:1/2 F#3 _:1/2 D#3:1/2 | F#3:1/2 A3:3/4 B3:1/4 A3:1/2 F#3 _:1/2 E3:1/2 |
    F#3:1/2 _:1/2 A3:1/2 _:1/2 G#3 _ | A3:1/2 B3:3/2 A3 _ |
    _:1 C#4:1/4 D4 C#4:3/4 D4:1/4 B3:1/4 A3:1/2 | A3:3/2 _:5/2 | _:4`,
  voices: [
    voice('bass', 'Pulsing bass', 'felt', .75, measures(chironChords.map(([root, answer]) =>
      `${root}:3/4 _:1/4 ${answer}:1/2 _:1/2 ${root}:3/4 E3:1/4 ${root}:1/2 _:1/2`))),
    voice('chops', 'Offbeat harp', 'harp', .37, measures(chironChords.map(([, , chord]) =>
      `_:1 ${chord}:1/2 _:3/2 A3:1/2 _:1/2`))),
    voice('bell', 'Signal bell', 'music box', .26, repeatPhrase('_:3/2 E5:1/2 _:2', 12)),
  ],
});

// Otis Galloway, The Magic Season (2024). CC BY 4.0.
// otisgallowayog.bandcamp.com/track/the-magic-season
// Opening keyboard figure and ii–V–I reharmonised for plucked strings.
const magic = arrangement(attribution, {
  id: 'the-magic-season',
  title: 'The Magic Season',
  credit: 'Otis Galloway · 2024',
  description: 'A modern Christmas groove from Edinburgh, with a rising keys hook and soft jazz chords.',
  source: 'https://otisgallowayog.bandcamp.com/track/the-magic-season',
  bpm: 87,
  bars: 8,
  division: 4,
  leadName: 'Keys hook',
  leadSound: 'harp',
  leadLevel: .88,
  melody: repeatPhrase(`E5:5/4 F#5:3/4 E5:1/2 D5:3/4 C#5:3/4 | _:1/4 G#4:2 E4:3/4 C#4 |
    E5:3/2 A5:1/2 B4 E5 | C#5:2 G#4 E4`, 2),
  voices: [
    voice('bass', 'Pocket bass', 'felt', .78, repeatPhrase(`
      B2:3/2 F#3:1/2 E2:3/2 E3:1/2 | A2:3/2 E3:1/2 A2 G#3:1/2 E3:1/2`, 4)),
    voice('voicing', 'Jazz voicings', 'harp', .39, repeatPhrase(`
      _:1/2 D4+F#4+A4:1/2 _:3/2 D4+G#4+C#5:1/2 _:1 |
      _:1/2 C#4+G#4+B4:1/2 _:3/2 E4+G#4+B4:1/2 _:1`, 4)),
    voice('bell', 'Soft chimes', 'music box', .28, repeatPhrase('_:7/2 C#5:1/2 | _:3 E5:1/2 C#5:1/2', 4)),
  ],
});

// Holizna, Snow Globe People (2026). CC BY 4.0 as linked on the release.
// holiznacc0.bandcamp.com/track/snow-globe-people
// The opening synth voicings are thinned and voiced as bell chords and replies.
const snowglobe = arrangement(attribution, {
  id: 'snow-globe-people',
  title: 'Snow Globe People',
  credit: 'Holizna · 2026',
  description: 'A lo-fi Christmas instrumental with slow-changing synth chords recast as ringing bells.',
  source: 'https://holiznacc0.bandcamp.com/track/snow-globe-people',
  bpm: 130,
  bars: 8,
  division: 4,
  leadName: 'Bell chords',
  leadLevel: .70,
  melody: repeatPhrase(`C#5+F5+G#5:2 A#4+C#5+F5:2 | _:3 C#5:1/2 G#4:1/2 |
    _:1 F5:1/2 C#5:1/2 _ B4+D#5+F#5+A#5 | _:2 F#5:1/2 D#5:1/2 G#4`, 2),
  voices: [
    voice('bass', 'Half-time bass', 'felt', .82, `C#3:2 F#2:3/2 C#3:1/2 | F#2:2 C#3 A#2 |
      F#2:3 G#2 | G#2:2 D#3 F#3 |
      C#3:2 F#2:3/2 C#3:1/2 | F#2:2 D#3:2 | D#3:3 G#2 | G#2:2 D#3 F#3`),
    voice('keys', 'Soft harp replies', 'harp', .41, repeatPhrase('_:3/4 C#4:1/4 _ G#4:1/2 _:3/2', 8)),
  ],
});

export const MODERN_CHRISTMAS = [chiron, magic, snowglobe];
