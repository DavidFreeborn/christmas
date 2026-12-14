import { arrangeTune, repeatPhrase } from './arrangement.js';
import { CHRISTMAS_PRESETS } from './christmas.js';

const measures = bars => bars.join(' | ');
const voice = (id, name, sound, volume, notes) => ({ id, name, sound, volume, notes });
const partyTune = options => arrangeTune(options, 'party');

// Carry the complete traditional lead and its pickup into the finer grid.
function carolGroove(id, options) {
  const carol = CHRISTMAS_PRESETS.find(piece => piece.id === id);
  const { credit, source, meter, bars } = carol;
  const score = partyTune({ credit, source, meter, bars, division: 4, melody: '_', ...options });
  score.parts[0].notes = carol.parts[0].notes.map(({ step, midi }) => ({ step: step * score.division / carol.division, midi }));
  return score;
}

const electroFunk = partyTune({
  id: 'carol-of-the-bells-funk',
  title: 'Carol of the Bells · Electro Funk',
  credit: 'Mykola Leontovych · Shchedryk',
  description: 'The three-beat bell figure slips against a four-beat bass groove. Harp chords land between the beats.',
  source: 'https://imslp.org/wiki/Carol_of_the_Bells_(Leontovych,_Mykola)',
  bpm: 118,
  bars: 6,
  division: 4,
  leadName: 'Bells',
  leadLevel: .72,
  melody: repeatPhrase('C5 B4:1/2 C5:1/2 A4', 8),
  voices: [
    voice('bass', 'Syncopated bass', 'felt', .86, repeatPhrase(`
      A2:3/4 _:1/4 A2:1/2 E3:1/2 _:3/4 G2:1/4 A2:3/4 _:1/4 |
      A2:1/2 _:1/4 E3:1/4 A3:1/2 _:1/2 G2:1/2 A2:1/2 E3:3/4 _:1/4`, 3)),
    voice('chops', 'Harp chops', 'harp', .40, repeatPhrase(`
      _:5/4 G3+B3+E4:1/4 _:3/4 C4+E4+G4:1/4 _:5/4 B3+E4:1/4`, 6)),
    voice('reply', 'Bell replies', 'music box', .32, repeatPhrase(`
      _:7/4 E5:1/4 _:1/2 G5:1/2 _:3/4 E5:1/4 |
      _:3/4 D5:1/4 _:7/4 C5:1/4 _:3/4 E5:1/4`, 3)),
  ],
});

const discoVoicings = {
  D: ['D2', 'D3', 'F#3+C#4'],
  A: ['A2', 'A3', 'G3+C#4'],
  Bm: ['B2', 'B3', 'D4+F#4'],
  G: ['G2', 'G3', 'B3+D4'],
};
const discoChords = 'D D A D A D Bm A D D G D'.split(' ').map(chord => discoVoicings[chord]);
const disco = carolGroove('deck-the-halls', {
  id: 'deck-the-halls-disco',
  title: 'Deck the Halls · Disco',
  description: 'Octave bass on the floor and bright harp chords on the offbeat, with the Welsh tune out front.',
  bpm: 129,
  leadName: 'Tune',
  leadLevel: .75,
  voices: [
    voice('bass', 'Octave bass', 'felt', .79, measures(discoChords.map(([root, octave]) =>
      `${root} A2 ${octave} A2`))),
    voice('chops', 'Offbeat harp', 'harp', .42, measures(discoChords.map(([, , chord]) =>
      repeatPhrase(`_:1/2 ${chord}:1/2 _:1/2 A3:1/2`, 2)))),
  ],
});

const gospelVoicings = {
  D: ['D2', 'C#3', 'F#3+C#4'],
  A: ['A2', 'G3', 'G3+C#4'],
  Bm: ['B2', 'A2', 'D4+F#4'],
  G: ['G2', 'F#3', 'B3+F#4'],
};
const gospelChords = 'D G A D Bm A D G D G A A D G A D'.split(' ').map(chord => gospelVoicings[chord]);
const gospelFunk = carolGroove('joy-to-the-world', {
  id: 'joy-to-the-world-gospel-funk',
  title: 'Joy to the World · Gospel Funk',
  description: 'The descending tune rides a backbeat, with bass pickups, seventh chords and short bell answers.',
  bpm: 141,
  leadSound: 'harp',
  leadName: 'Tune',
  leadLevel: .90,
  voices: [
    voice('bass', 'Gospel bass', 'felt', .79, measures(gospelChords.map(([root, pickup]) =>
      `${root}:3/4 _:1/4 A2:1/2 D3:1/2 _:3/4 A2:1/4 ${pickup}:1/2 A2:1/2`))),
    voice('chops', 'Backbeat chords', 'harp', .41, measures(gospelChords.map(([, , chord]) =>
      `_:1 ${chord}:1/2 A3:1/4 _:5/4 F#3+A3:1/2 _:1/2`))),
    voice('reply', 'Bell answers', 'music box', .39, `
      _:4 | _:3 B5:1/2 D6:1/2 | _:11/4 E5:1/4 G5:1/2 A5:1/2 | _:4 |
      _:5/2 F#5:1/2 D6:1/2 _:1/2 | _:3 E5:1/2 A5:1/2 | _:9/4 F#5:1/4 A5:1/2 D6:1/2 _:1/2 | _:4 |
      _:4 | _:3 G5:1/2 B5:1/2 | _:4 | _:3 E5:1/2 G5:1/2 |
      _:2 F#5:1/2 A5:1/2 _:1 | _:4 | _:4 | _:9/4 A5:1/4 F#5:1/2 D5:1/2 _:1/2`),
  ],
});

const funkVoicings = {
  Em: ['E2', 'B2', 'D3', 'G3+D4'],
  B7: ['B2', 'F#3', 'A2', 'A3+D#4'],
  Am: ['A2', 'E3', 'G2', 'G3+C4'],
  D: ['D2', 'A2', 'C3', 'F#3+C4'],
};
const funkChords = 'Em Em Em B7 Am D Em D Am B7 B7 Em Am B7 Em'.split(' ').map(chord => funkVoicings[chord]);
const minorFunk = carolGroove('god-rest-you-merry', {
  id: 'god-rest-you-merry-funk',
  title: 'God Rest You Merry, Gentlemen · Funk',
  description: 'A low, clipped bass riff and offbeat harp answer the minor-key melody, from the pickup through the refrain.',
  bpm: 120,
  leadSound: 'harp',
  leadName: 'Tune',
  leadLevel: .90,
  voices: [
    voice('bass', 'Bass riff', 'felt', .84, measures(funkChords.map(([root, fifth, pickup]) =>
      `${root}:3/4 E3:1/4 _:1/2 ${fifth}:1/2 E2:3/4 _:1/4 ${pickup}:1/2 E3:1/2`))),
    voice('chops', 'Offbeat harp', 'harp', .43, measures(funkChords.map(([, , , chord]) =>
      `_:1 ${chord}:1/4 _:5/4 B3:1/4 _:3/4 ${chord}:1/4 _:1/4`))),
  ],
});

const marchVoicings = {
  G: ['G2', 'G3', 'D3', 'F#2', 'B3+E4'],
  C: ['C3', 'C4', 'G3', 'B2', 'E4+G4'],
  D: ['D3', 'D4', 'A3', 'C3', 'F#3+C4'],
};
const marchChords = 'G G G G C G D G'.split(' ').map(chord => marchVoicings[chord]);
const fanfare = 'D5 D5:1/3 D5:1/3 D5:1/3 E5 E5';

const nutcrackerFunk = partyTune({
  id: 'nutcracker-march-funk',
  title: 'Nutcracker March · Funk',
  credit: 'Pyotr Ilyich Tchaikovsky',
  description: 'The fanfare keeps its triplets, then the answering run leans into a syncopated bass line.',
  source: 'https://imslp.org/wiki/The_Nutcracker_(suite),_Op.71a_(Tchaikovsky,_Pyotr)#IMSLP231707',
  bpm: 132,
  bars: 8,
  division: 6,
  leadName: 'Fanfare',
  leadLevel: .86,
  // Keep the fanfare exact and place the string section's short pickups late in the beat.
  melody: `${fanfare} | F#5 D5 E5:2 | ${fanfare} | F#5 D5 E5:11/6 E4:1/6 |
    C5:5/6 D5:1/6 C5:5/6 B4:1/6 A4:5/6 G4:1/6 F#4:5/6 D4:1/6 |
    B4:5/6 C5:1/6 B4:5/6 A4:1/6 G4:5/6 F#4:1/6 E4:5/6 G4:1/6 |
    F#4:5/6 E4:1/6 Eb4:5/6 A4:1/6 G4:5/6 F#4:1/6 E4:5/6 B4:1/6 |
    C5:5/6 B4:1/6 A4:5/6 G4:1/6 D5:5/6 C#6:1/6 D6`,
  voices: [
    voice('bass', 'Syncopated bass', 'felt', .82, measures(marchChords.map(([root, octave, fifth, approach]) =>
      `${root}:2/3 _:1/6 ${fifth}:1/6 ${octave}:1/2 ${root}:1/2 _:2/3 ${approach}:1/3 ${root}:2/3 _:1/3`))),
    voice('chops', 'Offbeat harp', 'harp', .40, measures(marchChords.map(([, , , , chord]) =>
      `_:1/2 ${chord}:1/3 _:7/6 D4:1/2 _:1 ${chord}:1/3 _:1/6`))),
  ],
});

const paradeVoicings = {
  C: ['C2', 'G2', 'A2', 'C3', 'E4+G4', 'A3+C4'],
  G: ['G2', 'D3', 'E3', 'G3', 'F3+B3', 'B3+D4'],
};
const paradeChords = 'C C C G G G G C'.split(' ').map(chord => paradeVoicings[chord]);

const paradeBoogie = partyTune({
  id: 'wooden-soldiers-boogie',
  title: 'Parade of the Wooden Soldiers · Boogie',
  credit: 'Leon Jessel · 1923 sheet music',
  description: 'The toy soldiers’ parade swings in triplets over a boogie bass and clipped backbeat chords.',
  source: 'https://commons.wikimedia.org/wiki/File:Parade_of_the_Wooden_Soldiers.pdf',
  bpm: 150,
  bars: 8,
  division: 3,
  leadName: 'Parade tune',
  leadLevel: .84,
  melody: `G4:2/3 C5:1/3 E4 A4 G4 | G4:2/3 C5:1/3 E4 A4 G4 | G4:5/3 G4:1/3 G4 C5 | C5 B4 B4:2 |
    G4:2/3 D5:1/3 F4 A4 G4 | G4:2/3 D5:1/3 F4 A4 G4 | G4:5/3 G4:1/3 G4 D5 | D5 C5 C5:2`,
  voices: [
    voice('bass', 'Boogie bass', 'felt', .82, measures(paradeChords.map(([root, fifth, sixth, octave]) =>
      `${root}:2/3 ${fifth}:1/3 ${sixth}:2/3 ${fifth}:1/3 ${octave}:2/3 ${fifth}:1/3 ${sixth}:2/3 ${fifth}:1/3`))),
    voice('chops', 'Backbeat harp', 'harp', .34, measures(paradeChords.map(([, , , , chord, reply]) =>
      `_:1 ${chord}:1/3 _:5/3 ${reply}:1/3 _:2/3`))),
  ],
});

export const PARTY_GROOVES = [electroFunk, disco, gospelFunk, minorFunk, nutcrackerFunk, paradeBoogie];
