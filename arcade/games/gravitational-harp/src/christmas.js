import { arrangeTune, repeatPhrase } from './arrangement.js';

const carolBookPage = page => 'https://www.pghardy.net/tunebooks/pgh_xmas_tunebook.pdf#page=' + page;

const arrangements = [
  {
    id: "shchedryk",
    title: "Shchedryk (Carol of the Bells)",
    credit: "Mykola Leontovych",
    description: "The four-note bell motif and two answering lines turn at different rates over a descending bass.",
    source: "https://imslp.org/wiki/Carol_of_the_Bells_(Leontovych,_Mykola)",
    meter: "3/4",
    division: 2,
    bpm: 136,
    melody: repeatPhrase("C5 B4:1/2 C5:1/2 A4", 8),
    bars: 8,
    leadName: "Bells",
    supportName: "Ground",
    harmony: "Am C/G F E Am C Dm E:Am",
    pattern: "stride",
    counter: { name: "Answer bells", sound: "music box", volume: .46, notes: repeatPhrase("C5:3 | E5:2 G5", 4) },
    supportLevel: 0.63,
    voices: [{ id: "descant", name: "Descant", sound: "music box", volume: .41,
      notes: repeatPhrase("C5 E5 G5 | A5:2 B5 | C6:3 | G5:2 E5", 2) }],
  },
  {
    id: "hallelujah-chorus",
    title: "Hallelujah Chorus",
    credit: "George Frideric Handel · Messiah",
    description: "The opening calls and final cadence, arranged in four parts from Handel’s choral score.",
    source: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=459",
    meter: "4/4",
    division: 4,
    bpm: 112,
    bars: 8,
    leadName: "Soprano",
    leadSound: "harp",
    melody: `D5:3/2 A4:1/2 B4:1/2 A4:1/2 _ | D5:3/2 A4:1/2 B4:1/2 A4:1/2 _:1/2 D5:1/4 D5:1/4 |
      D5:1/2 D5:1/2 _:1/2 D5:1/4 D5:1/4 D5:1/2 D5:1/2 _:1/2 D5:1/2 | C#5:1/2 D5 C#5:1/2 D5 _ |
      D5:1/2 D5:1/2 _:1/2 D5:1/4 D5:1/4 D5:1/2 D5:1/2 _:1/2 D5:1/4 D5:1/4 | D5:1/2 D5:1/2 _:2 D5 |
      D5:3 D5 | D5:4`,
    voices: [
      {
        id: "alto", name: "Alto", volume: 0.63,
        notes: `A4:3/2 A4:1/2 G4:1/2 F#4:1/2 _ | A4:3/2 A4:1/2 G4:1/2 F#4:1/2 _:1/2 A4:1/4 A4:1/4 |
          B4:1/2 A4:1/2 _:1/2 A4:1/4 A4:1/4 B4:1/2 A4:1/2 _:1/2 A4:1/2 | G4:1/2 F#4:1/2 E4:1/2 E4:1/2 F#4 _ |
          B4:1/2 A4:1/2 _:1/2 A4:1/4 A4:1/4 B4:1/2 A4:1/2 _:1/2 A4:1/4 A4:1/4 | B4:1/2 A4:1/2 _ _ F#4 |
          G4:3 G4 | F#4:4`,
      },
      {
        id: "tenor", name: "Tenor", volume: 0.56,
        notes: `F#4:3/2 D4:1/2 D4:1/2 D4:1/2 _ | F#4:3/2 D4:1/2 D4:1/2 D4:1/2 _:1/2 D4:1/4 D4:1/4 |
          G4:1/2 F#4:1/2 _:1/2 D4:1/4 D4:1/4 G4:1/2 F#4:1/2 _:1/2 D4:1/2 | E4:1/2 A3 A3:1/2 A3 _ |
          G4:1/2 F#4:1/2 _:1/2 D4:1/4 D4:1/4 G4:1/2 F#4:1/2 _:1/2 D4:1/4 D4:1/4 | G4:1/2 F#4:1/2 _ _ A3 |
          B3:3 B3 | A3:4`,
      },
      {
        id: "bass", name: "Bass", volume: 0.67,
        notes: `D3:3/2 F#3:1/2 G3:1/2 D3:1/2 _ | D3:3/2 F#3:1/2 G3:1/2 D3:1/2 _:1/2 F#3:1/4 F#3:1/4 |
          G3:1/2 D3:1/2 _:1/2 F#3:1/4 F#3:1/4 G3:1/2 D3:1/2 _:1/2 F#3:1/2 | E3:1/2 D3:1/2 A3:1/2 A3:1/2 D3 _ |
          G3:1/2 D3:1/2 _:1/2 F#3:1/4 F#3:1/4 G3:1/2 D3:1/2 _:1/2 F#3:1/4 F#3:1/4 | G3:1/2 D3:1/2 _ _ D3 |
          G3:3 G3 | D3:4`,
      },
    ],
  },
  {
    id: "sugar-plum-fairy",
    title: "Dance of the Sugar Plum Fairy",
    credit: "Pyotr Ilyich Tchaikovsky",
    description: "The celesta theme from The Nutcracker, with chromatic offbeats beneath it.",
    source: "https://imslp.org/wiki/The_Nutcracker_(ballet),_Op.71_(Tchaikovsky,_Pyotr)",
    meter: "2/4",
    division: 4,
    bpm: 82,
    melody: `_:1/2 G6:1/4 E6:1/4 G6:1/2 F#6:1/2 | D#6:1/2 E6:1/2 D6:1/4 D6:1/4 D6:1/2 | C#6:1/4 C#6:1/4 C#6:1/2 C6:1/4 C6:1/4 C6:1/2 | B5:1/4 E6:1/4 C6:1/4 E6:1/4 B5:1/2 _:1/2 |
      _:1/2 G5:1/4 E5:1/4 G5:1/2 F#5:1/2 | C6:1/2 B5:1/2 G6:1/4 G6:1/4 G6:1/2 | F#6:1/4 F#6:1/4 F#6:1/2 E6:1/4 E6:1/4 E6:1/2 | D#6:1/4 F#6:1/4 E6:1/4 F#6:1/4 D#6:1/2 _:1/2`,
    bars: 8,
    leadName: "Celesta theme",
    counter: { name: "Pizzicato", sound: "felt", volume: 0.64, notes: "E3:1/2 G3+B3:1/2 E3:1/2 A3+C4:1/2 | E3:1/2 A#3+C#4:1/2 E3:1/2 B3+D4:1/2 | E3:1/2 C#4+E4:1/2 E3:1/2 D#4+F#4:1/2 | E3+G3:1/2 F#3+A3:1/2 E3+G3:1/2 B2:1/2 | A#2:1/2 E3+G3+C4:1/2 A2:1/2 D#3+F#3+C4:1/2 | G2:1/2 E3+G3+B3:1/2 F#2:1/2 F#3+A#3:1/2 | F#3:1/2 G#3+B3:1/2 F#3:1/2 A#3+C#4:1/2 | B2+F#3:1/2 C3+A#3:1/2 B2+F#3:1/2 B2:1/2" },
  },
  {
    id: "gaudete",
    title: "Gaudete",
    credit: "Piae Cantiones, 1582",
    description: "The original tenor of the Renaissance refrain over plucked open fifths.",
    source: "https://urresearch.rochester.edu/fileDownloadForInstitutionalItem.action?itemFileId=85561&itemId=25693#page=60",
    meter: "4/4",
    division: 2,
    bpm: 147,
    melody: `G4:2 Bb4:2 A4:2 Bb4 C5 | D5:2 D5 C5:2 Bb4 A4:2 | A4:2 A4:2 Bb4:2 C5:3 Bb4 A4:2 | G4 F4:2 G4 A4:2 G4:4 _:2`,
    bars: 10,
    leadSound: "harp",
    harmony: "G5 G5 Dm:Gm G5 Dm F5 G5 Cm:F G5 Dm:Gm",
    pattern: "drone",
    supportLevel: 0.58,
  },
  {
    id: "coventry-carol",
    title: "Coventry Carol",
    credit: "Traditional English lullaby",
    description: "A minor-key lullaby whose final phrase closes with a major third.",
    source: carolBookPage(5),
    meter: "3/4",
    division: 2,
    bpm: 114,
    melody: `E4 E4 D#4 | E4:2 G4 | F#4:3/2 F#4:1/2 E4:1/2 E4:1/2 | D#4:3 |
      E4 F#4 G4 | A4 F#4:2 | E4:2 B4 | A4:3/2 A4:1/2 G4:1/2 G4:1/2 |
      F#4:2 G4 | F#4:2 E4 | D#4:3 | E4 F#4 G4 |
      A4 F#4:2 | G#4:3`,
    bars: 14,
    harmony: "Em B Em B Em D Em C D B B Em D E",
    pattern: "sparse",
    leadSound: "harp",
  },
  {
    id: "riu-riu-chiu",
    title: "Ríu Ríu Chíu",
    credit: "Cancionero de Uppsala, 1556",
    description: "The Renaissance refrain keeps its dance pulse over a recurring D–A fifth and low cadence notes.",
    source: "https://s9.imslp.org/files/imglnks/usimg/6/66/IMSLP252922-PMLP304835-46_riu_riu_chiu.pdf#page=1",
    meter: "4/4",
    division: 2,
    bpm: 132,
    melody: `A4 A4 G4 A4 F4:2 E4 D4:2 E4 F4 G4 A4:2 A4:2 _:2 | A4 A4 G4 A4 F4:2 E4 G4:2 G4 E4 F4 D4:2 D4:2 _:2 | A4 A4 G4 A4 F4:2 E4 G4:2 G4 E4 F4 D4:2 D4:2`,
    bars: 13,
    leadSound: "harp",
    harmony: "D5 D5 G5 A5 D5 D5 G5 A5 D5 D5:A5 D5 G5 A5:D5",
    pattern: "pulse",
    supportName: "Open fifths",
    supportSound: "harp",
    counter: { name: "Running fifth", volume: .55, notes: repeatPhrase("_ D3 _ A3", 13) },
  },
  {
    id: "patapan",
    title: "Patapan",
    credit: "Bernard de La Monnoye",
    description: "The Burgundian pipe-and-drum tune over a recurring G–D drone and a short cadence on the bass.",
    source: "https://www.mobilehymns.org/PDF/Pat_A_Pan.pdf",
    meter: "4/4",
    division: 2,
    bpm: 168,
    melody: `_:2 G4 G4 | D5 D5 C5 D5 | Bb4 A4:.5 Bb4:.5 C5 A4 | D5:2 Bb4:2 |
      A4:2 A4 Bb4 | A4 F#4 G4 A4 | Bb4:2 G4:.5 A4:.5 Bb4:.5 C5:.5 | D5:2 C5:.5 D5:.5 C5:.5 Bb4:.5 |
      A4:2 A4 Bb4 | A4 F#4 G4 A4 | Bb4 A4:.5 Bb4:.5 C5 Bb4:.5 A4:.5 | D5:2 A4:2 |
      G4:4`,
    bars: 13,
    harmony: "G5 G5 Gm:D7 Gm D7 D7:Gm Gm Gm D7 D7:Gm Gm Gm:D7 Gm",
    pattern: "pulse",
    leadSound: "harp",
    supportName: "Drum pulse",
    counter: { name: "Drone", sound: "harp", volume: .48, notes: repeatPhrase("G3:2 D4:2", 13) },
  },
  {
    id: "personent-hodie",
    title: "Personent Hodie",
    credit: "Traditional tune · Holst’s version",
    description: "Holst’s version of the old processional melody over open fifths.",
    source: "https://imslp.org/wiki/Christmas_Song_(Holst,_Gustav)",
    meter: "4/4",
    division: 2,
    bpm: 142,
    melody: `G4 Ab4 Bb4:2 | Bb4:2 Bb4:2 | Ab4 Bb4 C5:2 | C5:2 C5:2 |
      G4 Ab4 Bb4:2 | Ab4 G4 F4:2 | G4 F4 F4 Eb4 | F4:2 F4:2`,
    bars: 8,
    harmony: "Eb:Eb5 Bb5 Ab:Ab5 Fm Eb Ab:Fm Cm:Fm Fm",
    pattern: "drone",
    leadSound: "harp",
  },
  {
    id: "fum-fum-fum",
    title: "Fum Fum Fum",
    credit: "Traditional Catalan carol",
    description: "The Catalan dance over a repeating E pulse and short A-minor cadence figures.",
    source: "https://www.llucanes.cat/wp-content/uploads/2021/12/Annex-2-Cancons-de-Nadal-al-Llucanes.pdf#page=6",
    meter: "4/4",
    division: 4,
    bpm: 150,
    melody: `A4:.75 G#4:.25 A4:.5 C5:.5 B4:.5 A4:.5 G#4:.5 E4:.5 A4:.5 _:.5 G#4 A4:1.5 _:.5 | A4:.75 G#4:.25 A4:.5 C5:.5 B4:.5 A4:.5 G#4:.5 E4:.5 A4:.5 _:.5 G#4 A4 _:.5 G4:.25 G4:.25 | C5:.5 C5:.5 B4:.5 B4:.5 C5:.5 C5:.5 B4:.5 B4:.5 C5:.5 C5:.5 B4:.5 B4:.5 C5:1.5 B4:.25 C5:.25 D5:.75 C5:.25 B4:.75 A4:.25 G#4:.5 E4:.5 A4:.5 G#4:.5 A4:.5 C5:.5 B4:.5 A4:.5 G#4:.5 E4:.5 A4:.5 _:.5 G#4 A4 _:.5 G4:.25 G4:.25 | C5:.5 C5:.5 B4:.5 B4:.5 C5:.5 C5:.5 B4:.5 B4:.5 C5:.5 C5:.5 B4:.5 B4:.5 C5:1.5 B4:.25 C5:.25 D5:.75 C5:.25 B4:.75 A4:.25 G#4:.5 E4:.5 A4:.5 G#4:.5 A4:.5 C5:.5 B4:.5 A4:.5 G#4:.5 E4:.5 A4:.5 _:.5 G#4 A4 _ _:2`,
    bars: 14,
    harmony: "Am:E Am:E Am:E Am:E Am:C Am:C Dm:E Am:E Am:E Am:C Am:C Dm:E Am:E Am:E",
    pattern: "pulse",
    leadSound: "harp",
    counter: { name: "Dance pulse", sound: "felt", volume: .44, notes: repeatPhrase("E3 _:1/2 E3:1/2", 28) },
  },
  {
    id: "christmas-is-coming",
    title: "Christmas Is Coming",
    credit: "Traditional English round",
    description: "Four planets play the English round on shared strings, two bars apart.",
    source: "https://abcnotation.com/tunePage?a=trillian.mit.edu%2F~jc%2Fmusic%2Fabc%2Fmirror%2Ffolkinfo.org%2FChristmas_is_Coming%2F0000",
    meter: "4/4",
    division: 2,
    bpm: 118,
    melody: `C5 C5:.5 B4:.5 A4 A4:.5 A4:.5 | G4:.5 A4:.5 G4:.5 F4:.5 E4:2 | G4:.5 G4:.5 C4:.5 C4:.5 D4:.5 D4:.5 F4:.5 F4:.5 | E4 D4 C4 C4:.5 C4:.5 |
      C5:.5 C5:.5 C5:.5 B4:.5 A4 A4:.5 A4:.5 | G4:.5 A4:.5 G4:.5 F4:.5 E4 E4:.5 F4:.5 | G4:.5 G4:.5 C4:.5 C4:.5 D4 F4:.5 F4:.5 | E4 D4 C4:2`,
    bars: 8,
    echo: [2, 4, 6],
    leadName: "Entry 1",
    leadLevel: 0.76,
    octave: 1,
  },
  {
    id: "gabriels-message",
    title: "Gabriel’s Message",
    credit: "Traditional Basque carol",
    description: "A lilting Basque melody with an open-fifth harp accompaniment.",
    source: carolBookPage(7),
    meter: "3/4",
    division: 3,
    bpm: 100,
    melody: `B3:.5 | E4 G4:.5 F#4 A4:.5 G4 F#4:.5 | E4:1.5 F#4:1.5 B3:2 _:.5 B3:.5 | E4 G4:.5 F#4 A4:.5 G4 F#4:.5 |
      E4:2.5 D4:.5 E4:2 _:.5 G4:.5 | G4 A4:.5 G4 F#4:.5 G4 A4:.5 B4 B4:.5 | A4:1.5 G4:1.5 F#4:2 _:.5 G4:.5 | A4 G4:.5 F#4 E4:.5 F#4:1.5 B3:1.5 |
      E4:1.5 G4:.5 F#4:.5 G4:.5 E4:2.5 D4:.5 | E4:6 _:.5`,
    bars: 12,
    quarterUnits: 1.5,
    pickup: 0.5,
    leadSound: "harp",
    supportLevel: 0.45,
    harmony: "Em C:D Bm Em C:D Em G Em Bm Am:B C:D Em",
    pattern: "sparse",
  },
  {
    id: "waltz-of-the-flowers",
    title: "Waltz of the Flowers",
    credit: "Pyotr Ilyich Tchaikovsky",
    description: "Eight bars of the Nutcracker waltz with their original triplet turns.",
    source: "https://imslp.org/wiki/The_Nutcracker_(ballet),_Op.71_(Tchaikovsky,_Pyotr)",
    meter: "3/4",
    division: 3,
    bpm: 162,
    melody: `D5+F#5:2 A4+C#5 | C#5+E5:2 G4+B4 | B4+D5:2 E4+G4 | A5+C#6:1/3 D6:1/3 C#6:1/3 A5+B5 A#5+C#6 |
      D5+G5:2 G4+D5 | C#5+F#5:2 G4+C#5 | C#5+E5:2 F#4+A4 | F#5+D6:1/3 E6:1/3 D6:1/3 F#5+C#6 F#5+D6`,
    bars: 8,
    leadSound: "harp",
    counter: { name: "Waltz bass", sound: "felt", volume: 0.55, notes: "D3 F#3+A3 F#3+A3 | A2 F#3+A3 F#3+A3 | E3 G3+B3 G3+B3 | A2 E3+G3+A3 E3+G3+A3 | B2 D3+G3 D3+G3 | A2 G3+A3 G3+A3 | D3 F#3+A3 F#3+A3 | A2 F#3+A3 F#3+A3" },
  },
  {
    id: "christmas-concerto",
    title: "Christmas Concerto · Pastorale",
    credit: "Arcangelo Corelli",
    description: "The opening of Corelli’s Pastorale over plucked drones, with a shortened cadence.",
    source: "https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=298",
    meter: "6/8",
    division: 3,
    bpm: 68,
    melody: `B4 C5:.5 D5 B4:.5 | E5 D5:.5 E5:.5 D5:.5 C5:.5 | D5 C5:.5 D5 B4:.5 | C5:.5 D5:.5 B4:.5 A4 D5:.5 |
      B4 C5:.5 D5 B4:.5 | F#5 G5:.5 A5 F#5:.5 | B5 A5:.5 B5:.5 A5:.5 G5:.5 | A5 G5:.5 A5 F#5:.5 |
      G5:.5 A5:.5 F#5:.5 E5 A5:.5 | F#5 G5:.5 A5 F#5:.5 | G6:3 | G6:1.5 F#6:1.5 |
      G6:3`,
    bars: 13,
    harmony: "G G G D G D G D/F# Em:D D G D G",
    pattern: "drone",
    leadSound: "harp",
    supportName: "Drone",
    supportSound: "harp",
    supportLevel: 0.49,
  },
  {
    id: "pifa",
    title: "Pifa (Pastoral Symphony)",
    credit: "George Frideric Handel",
    description: "The lilting opening of the shepherds’ interlude in Messiah, with an abridged cadence.",
    source: "https://imslp.org/wiki/Messiah,_HWV_56_(Handel,_George_Frideric)",
    meter: "6/8",
    division: 6,
    bpm: 72,
    melody: `C5 D5:.5 E5 F5:.5 | G5:1.5 A5:1.5 | G5:.75 F5:.25 E5:.5 F5:1.5 | E5:1.5 F5:.25 G5:.25 A5:1 |
      G5:.75 F5:.25 E5:.5 F5:1.5 | E5:2.5 D5:.5 | E5:.75 F5:.25 G5:.5 F5:.75 G5:.25 E5:.5 | D5:1.5 G5 D5:.5 |
      E5 D5:.5 E5:.75 D5:.25 C5:.5 | D5:1.5 E5:.25 F5:.25 G5:1 | E5 D5:.25 F5:.25 E5:1.5 | D5 G4:.5 G5:1.5 |
      G5:.75 F5:.25 E5:.5 E5 D5:.5 | C5:3`,
    bars: 14,
    harmony: "C C C:F C G:C C:G C:F G C C:G C G C:G C",
    pattern: "sparse",
    leadSound: "harp",
  },
  {
    id: "in-dulci-jubilo",
    title: "In Dulci Jubilo",
    credit: "Traditional German carol",
    description: "A medieval tune in two lilting beats, with low plucked fifths.",
    source: carolBookPage(11),
    meter: "6/8",
    division: 3,
    bpm: 95,
    melody: `G4:1/2 | G4 G4:1/2 B4 C5:1/2 | D5 E5:1/2 D5 D5:1/2 | G4 G4:1/2 B4 C5:1/2 |
      D5 E5:1/2 D5 D5:1/2 | D5 E5:1/2 D5 C5:1/2 | B4:3/2 G4 G4:1/2 | A4 A4:1/2 B4 A4:1/2 |
      G4 A4:1/2 B4 B4:1/2 | D5 E5:1/2 D5 C5:1/2 | B4:3/2 G4 G4:1/2 | A4 A4:1/2 B4 A4:1/2 |
      G4 A4:1/2 B4 B4:1/2 | E4 E4:1/2 F#4:1/2 E4:1/2 F#4:1/2 | G4:3/2 D5:3/2 | B4 B4:1/2 A4:1/2 G4:1/2 A4:1/2 |
      G4:3/2 _`,
    bars: 16,
    pickup: 0.5,
    harmony: "G D:G G D:G G D:G D G G D:G Am:D G C:D G Em:D G",
    pattern: "drone",
  },
  {
    id: "infant-holy",
    title: "Infant Holy, Infant Lowly",
    credit: "Traditional Polish carol",
    description: "A Polish lullaby in three, with a softly rolled accompaniment.",
    source: carolBookPage(11),
    meter: "3/4",
    division: 2,
    bpm: 119,
    melody: `D4:1/2 D4:1/2 G4 G4 | F#4:1/2 G4:1/2 A4 A4 | B4:1/2 C5:1/2 D5 C5 | B4:1/2 A4:1/2 G4:2 |
      D4:1/2 D4:1/2 G4 G4 | F#4:1/2 G4:1/2 A4 A4 | B4:1/2 C5:1/2 D5 C5 | B4:1/2 A4:1/2 G4:2 |
      G4:1/2 F#4:1/2 E4 E4 | A4:1/2 G4:1/2 F#4 F#4 | B4:1/2 A4:1/2 G4 G4 | C5:1/2 B4:1/2 A4 A4 |
      B4:1/2 C5:1/2 D5 C5 | B4:1/2 A4:1/2 G4:2 | B4:1/2 C5:1/2 D5 C5 | B4:1/2 A4:1/2 G4:2`,
    bars: 16,
    harmony: "G D G:D G G D G:D G Em D G C G:D G G:D G",
    pattern: "arpeggio",
    leadSound: "harp",
  },
  {
    id: "emmanuel",
    title: "O Come, O Come, Emmanuel",
    credit: "Veni Emmanuel · chant melody",
    description: "The chant melody over open fifths, with a shortened verse and the refrain.",
    source: carolBookPage(15),
    meter: "4/4",
    division: 2,
    bpm: 124,
    melody: `E4 | G4 B4 B4 B4 | A4 C5 B4 A4 | G4:3 A4 |
      B4 G4 E4 G4 | A4 F#4 E4 D4 | E4:3 A4 | _:1 D5 D5:2 |
      B4:3 B4 | A4 C5 B4 A4 | G4:3 A4 | B4 G4 E4 G4 |
      A4 F#4 E4 D4 | E4:3`,
    bars: 13,
    pickup: 1,
    harmony: "Em Am Em Em Am:D Em G Em Am Em C:G D Em",
    pattern: "drone",
    leadSound: "harp",
  },
  {
    id: "god-rest-you-merry",
    title: "God Rest You Merry, Gentlemen",
    credit: "Traditional English carol",
    description: "A minor-key verse and refrain with a lightly accented bass.",
    source: carolBookPage(8),
    meter: "4/4",
    division: 2,
    bpm: 135,
    melody: `E4 | E4 B4 B4 A4 | G4 F#4 E4 D4 | E4 F#4 G4 A4 |
      B4:3 E4 | C5 A4 B4 C5 | D5 E5 B4 A4 | G4 E4 F#4 G4 |
      A4:2 G4 A4 | B4:2 C5 B4 | B4 A4 G4 F#4 | E4:2 G4:1/2 F#4:1/2 E4 |
      A4:2 G4 A4 | B4 C5 D5 E5 | B4 A4 G4 F#4 | E4:3`,
    bars: 15,
    pickup: 1,
    harmony: "Em Am:D Em Am:B Am D:Em Em D Am:B B Em Am B Em Em",
    pattern: "march",
    leadSound: "harp",
  },
  {
    id: "we-three-kings",
    title: "We Three Kings",
    credit: "John Henry Hopkins Jr.",
    description: "The minor verse and major refrain share a lilting B pedal while the low roots change.",
    source: carolBookPage(20),
    meter: "6/8",
    division: 3,
    bpm: 101,
    melody: `B4 A4:1/2 G4 E4:1/2 | F#4:1/2 G4:1/2 F#4:1/2 E4:3/2 | B4 A4:1/2 G4 E4:1/2 | F#4:1/2 G4:1/2 F#4:1/2 E4:3/2 |
      G4 G4:1/2 A4 A4:1/2 | B4 B4:1/2 D5:1/2 C5:1/2 B4:1/2 | A4:1/2 B4:1/2 A4:1/2 G4 F#4:1/2 | E4:3/2 _:3/2 |
      G4 G4:1/2 G4 D4:1/2 | G4 E4:1/2 G4:3/2 | G4 G4:1/2 G4 D4:1/2 | G4 E4:1/2 G4:3/2 |
      G4 G4:1/2 A4 B4:1/2 | C5 B4:1/2 A4 B4:1/2 | G4 G4:1/2 G4 D4:1/2 | G4 E4:1/2 G4:3/2`,
    bars: 16,
    harmony: "Em B:Em Em B:Em G D:G Am:B Em G C:G G C:G G C:D G:D G",
    pattern: "pulse",
    counter: { name: "Processional pedal", sound: "harp", volume: .41, notes: repeatPhrase("B2:3/2 B3:3/2", 16) },
  },
  {
    id: "greensleeves",
    title: "Greensleeves (What Child Is This?)",
    credit: "Traditional English melody",
    description: "The old Greensleeves air with its verse, raised leading tone and refrain.",
    source: carolBookPage(21),
    meter: "3/4",
    division: 2,
    bpm: 127,
    melody: `E4 | G4:2 A4 | B4:3/2 C5:1/2 B4 | A4:2 F#4 |
      D4:3/2 E4:1/2 F#4 | G4:2 E4 | E4:3/2 D#4:1/2 E4 | F#4:2 D#4 |
      E4:2 | B3:3 | D5:3 | D5:3/2 C#5:1/2 B4 |
      A4:2 F#4 | D4:3/2 E4:1/2 F#4 | G4:2 E4 | D#4:3/2 C#4:1/2 D#4 |
      E4:3`,
    bars: 16,
    pickup: 1,
    harmony: "Em G D D Em C B Em G G D D Em C B Em",
    pattern: "arpeggio",
    leadSound: "harp",
  },
  {
    id: "huron-carol",
    title: "Huron Carol",
    credit: "Une jeune pucelle · French melody",
    description: "The old French air used for the carol, with a quiet lower part.",
    source: carolBookPage(10),
    meter: "4/4",
    division: 2,
    bpm: 118,
    melody: `E4 | A4 B4 C5 D5 | C5 B4 A4 G4 | A4 A4 B4 G4 |
      A4:3 E4 | E5 E5 B4 C5 | D5 C5 B4 B4 | C5 B4 A4 A4 |
      B4 A4 A4 G4 | E4:2 A4 A4 | G4 F4 E4:2 | A4:2 G4 E4 |
      A4:3`,
    bars: 12,
    pickup: 1,
    harmony: "Am Dm:Am G Am Em:Am Dm Em Am G Am Dm:Em Am",
    pattern: "sparse",
    leadSound: "harp",
  },
  {
    id: "ding-dong",
    title: "Ding Dong Merrily on High",
    credit: "Thoinot Arbeau · Branle de l’Official",
    description: "The French dance tune, with its descending Gloria and quick harp replies.",
    source: carolBookPage(6),
    meter: "4/4",
    division: 2,
    bpm: 156,
    melody: `G4 G4 A4:1/2 G4:1/2 F#4:1/2 E4:1/2 | D4:3 D4 | E4 G4 G4 F#4 | G4:2 G4:2 |
      D5:3/2 C5:1/2 B4:1/2 C5:1/2 D5:1/2 B4:1/2 | C5:3/2 B4:1/2 A4:1/2 B4:1/2 C5:1/2 A4:1/2 | B4:3/2 A4:1/2 G4:1/2 A4:1/2 B4:1/2 G4:1/2 | A4:3/2 G4:1/2 F#4:1/2 G4:1/2 A4:1/2 F#4:1/2 |
      G4:3/2 F#4:1/2 E4:1/2 F#4:1/2 G4:1/2 E4:1/2 | F#4:3/2 E4:1/2 D4 D4 | E4 G4 G4 F#4 | G4:2 G4:2`,
    bars: 12,
    harmony: "G D G:D G G Am G D G D G:D G",
    pattern: "bells",
  },
  {
    id: "i-saw-three-ships",
    title: "I Saw Three Ships",
    credit: "Traditional English carol",
    description: "A sailing tune in a quick six-eight, accompanied by open fifths.",
    source: carolBookPage(11),
    meter: "6/8",
    division: 3,
    bpm: 113,
    melody: `D4:1/2 | G4 G4:1/2 A4 B4:1/2 | D5 B4:1/2 A4 C5:1/2 | B4 G4:1/2 G4 B4:1/2 |
      A4 F#4:1/2 D4 D4:1/2 | G4 G4:1/2 A4 B4:1/2 | D5 B4:1/2 A4 C5:1/2 | B4 G4:1/2 G4:1/2 A4:1/2 B4:1/2 |
      A4:3/2 G4`,
    bars: 8,
    pickup: 0.5,
    harmony: "G G:C G D G G:C G:D D:G",
    pattern: "dance",
    leadSound: "harp",
    supportSound: "harp",
  },
  {
    id: "sussex-carol",
    title: "Sussex Carol",
    credit: "Traditional English carol",
    description: "The lilting Sussex tune with an arpeggiated harp accompaniment.",
    source: carolBookPage(19),
    meter: "6/8",
    division: 3,
    bpm: 113,
    melody: `D5:1/2 | D5 B4:1/2 C5 D5:1/2 | B4:1/2 A4:1/2 G4:1/2 A4 F#4:1/2 | G4 G4:1/2 A4:1/2 B4:1/2 C5:1/2 |
      B4 A4:1/2 G4 | D5:1/2 | D5 B4:1/2 C5 D5:1/2 | B4:1/2 A4:1/2 G4:1/2 A4 F#4:1/2 |
      G4 G4:1/2 A4:1/2 B4:1/2 C5:1/2 | B4 A4:1/2 G4 | A4:1/2 | A4:3/2 A4 G4:1/2 |
      A4:1/2 B4:1/2 C5:1/2 D5:1/2 C5:1/2 B4:1/2 | A4:3 | D5:3/2 E5:3/2 | D5:3/2 C5 B4:1/2 |
      A4:1/2 G4:1/2 A4:1/2 G4`,
    bars: 14,
    pickup: 0.5,
    harmony: "G:C Em:D G:C D:G G:C Em:D G:C D:G D G D G:C G:D G",
    pattern: "arpeggio",
    leadSound: "harp",
  },
  {
    id: "holly-and-ivy",
    title: "The Holly and the Ivy",
    credit: "Traditional English carol",
    description: "A gentle dance in three, with two phrases over a plucked bass.",
    source: carolBookPage(10),
    meter: "3/4",
    division: 2,
    bpm: 142,
    melody: `G4 | G4:1/2 G4:1/2 G4 E5 | D5 B4:3/2 G4:1/2 | G4:1/2 G4:1/2 G4 E5 |
      D5:2 D5:1/2 C5:1/2 | B4:1/2 A4:1/2 G4 B4:1/2 B4:1/2 | E4:1/2 E4:1/2 D4 G4:1/2 A4:1/2 | B4:1/2 C5:1/2 B4 A4 |
      G4:2`,
    bars: 8,
    pickup: 1,
    harmony: "G G G G G C:G G:D G",
    pattern: "arpeggio",
    leadSound: "harp",
  },
  {
    id: "wassailing",
    title: "Here We Come A-Wassailing",
    credit: "Traditional English wassail",
    description: "The opening verse on a plucked bass, with a short returning cadence.",
    source: carolBookPage(9),
    meter: "6/8",
    division: 3,
    bpm: 104,
    melody: `_:1/2 D4:1/2 | D4 E4:1/2 F#4 E4:1/2 | D4 E4:1/2 F#4 E4:1/2 | D4 A4:1/2 A4 A4:1/2 |
      A4:3/2 _:3/2 | B4 B4:1/2 A4 F#4:1/2 | A4:3/2 G4 F#4:1/2 | E4 D4:.5 E4 F#4:.5 |
      G4 E4:.5 A4 C#4:.5 | D4:2`,
    bars: 9,
    pickup: 1,
    harmony: "D D D:A D G:D A Em A D",
    pattern: "dance",
    leadSound: "harp",
  },
  {
    id: "silent-night",
    title: "Silent Night",
    credit: "Franz Xaver Gruber",
    description: "A quiet six-eight setting with the melody’s dotted notes and a low harp.",
    source: carolBookPage(19),
    meter: "6/8",
    division: 6,
    bpm: 60,
    melody: `G4:3/4 A4:1/4 G4:1/2 E4:3/2 | G4:3/4 A4:1/4 G4:1/2 E4 _:1/2 | D5 D5:1/2 B4:3/2 | C5 C5:1/2 G4 _:1/2 |
      A4 A4:1/2 C5:3/4 B4:1/4 A4:1/2 | G4:3/4 A4:1/4 G4:1/2 E4 _:1/2 | A4 A4:1/2 C5:3/4 B4:1/4 A4:1/2 | G4:3/4 A4:1/4 G4:1/2 E4 _:1/2 |
      D5 D5:1/2 F5:3/4 D5:1/4 B4:1/2 | C5:3/2 E5 _:1/2 | C5:1/2 G4:1/2 E4:1/2 G4:3/4 F4:1/4 D4:1/2 | C4:3/2 _:3/2`,
    bars: 12,
    harmony: "C C G G:C F C F C G C C:G C",
    pattern: "sparse",
    supportSound: "harp",
    supportLevel: 0.46,
  },
  {
    id: "bleak-midwinter",
    title: "In the Bleak Midwinter",
    credit: "Gustav Holst · Cranham",
    description: "Holst’s hymn tune in a quiet register, with simple closing harmonies.",
    source: carolBookPage(11),
    meter: "4/4",
    division: 2,
    bpm: 108,
    melody: `B4:3/2 C5:1/2 D5 B4 | A4:2 G4 _ | A4:3/2 B4:1/2 A4 E4 | A4:2 _ _ |
      B4:3/2 C5:1/2 D5 B4 | A4:2 G4 _ | A4 B4 A4:3/2 G4:1/2 | G4:4 |
      C5:3/2 B4:1/2 C5 D5 | E5:2 B4:2 | D5 B4 A4 G4 | F#4:3 _ |
      B4:3/2 C5:1/2 D5 B4 | A4:2 G4 _ | A4 B4 A4:3/2 G4:1/2 | G4:4`,
    bars: 16,
    harmony: "G D:G Am E:Am G D:G D:G G Am C:Em Em:G D G D:G D:G G",
    pattern: "sparse",
    leadSound: "harp",
    supportLevel: 0.45,
  },
  {
    id: "first-nowell",
    title: "The First Nowell",
    credit: "Traditional English carol",
    description: "The verse and refrain over low plucks that leave space for the melody.",
    source: carolBookPage(7),
    meter: "3/4",
    division: 2,
    bpm: 136,
    melody: `F#4:1/2 E4:1/2 | D4:3/2 E4:1/2 F#4:1/2 G4:1/2 | A4:2 B4:1/2 C#5:1/2 | D5 C#5 B4 |
      A4:2 B4:1/2 C#5:1/2 | D5 C#5 B4 | A4 B4 C#5 | D5 A4 G4 |
      F#4:2 | F#4:1/2 E4:1/2 | D4:3/2 E4:1/2 F#4:1/2 G4:1/2 | A4:2 D5:1/2 C#5:1/2 |
      B4:2 B4 | A4:3 | D5 C#5 B4 | A4 B4 C#5 |
      D5 A4 G4 | F#4:2`,
    bars: 16,
    pickup: 1,
    harmony: "D D:Bm Bm A D A D D D D Bm A D A D D",
    pattern: "sparse",
    leadSound: "harp",
  },
  {
    id: "o-tannenbaum",
    title: "O Tannenbaum",
    credit: "Traditional German melody",
    description: "A dotted German waltz with a soft bass and a returning first phrase.",
    source: carolBookPage(16),
    meter: "3/4",
    division: 4,
    bpm: 142,
    melody: `A3 | D4:3/4 D4:1/4 D4 E4 | F#4:3/4 F#4:1/4 F#4:3/2 F#4:1/2 | E4:1/2 F#4:1/2 G4 C#4 |
      E4 D4 | _:1/2 A4:1/2 | A4:1/2 F#4:1/2 B4:3/2 A4:1/2 | A4:1/2 G4:1/2 G4:3/2 G4:1/2 |
      G4:1/2 E4:1/2 A4:3/2 G4:1/2 | G4:1/2 F#4:1/2 F#4 | A3 | D4:3/4 D4:1/4 D4 E4 |
      F#4:3/4 F#4:1/4 F#4:3/2 F#4:1/2 | E4:1/2 F#4:1/2 G4 C#4 | E4 D4`,
    bars: 12,
    pickup: 1,
    harmony: "D D G:A D D Bm Em A D D G:A D",
    pattern: "waltz",
    leadSound: "harp",
  },
  {
    id: "royal-davids-city",
    title: "Once in Royal David’s City",
    credit: "Henry John Gauntlett · Irby",
    description: "The complete hymn tune with an open, gentle harp accompaniment.",
    source: carolBookPage(16),
    meter: "4/4",
    division: 2,
    bpm: 120,
    melody: `D4 F#4 G4:3/2 G4:1/2 | G4:1/2 F#4:1/2 G4:1/2 A4:1/2 A4 G4 | G4 B4 D5:3/2 B4:1/2 | B4:1/2 A4:1/2 G4:1/2 F#4:1/2 G4:2 |
      E5 E5 D5:3/2 G4:1/2 | C5 C5 B4:2 | E5 E5 D5:3/2 B4:1/2 | B4:1/2 A4:1/2 G4:1/2 F#4:1/2 G4:2`,
    bars: 8,
    harmony: "G D:G G D:G C:D C:G C:D D:G",
    pattern: "arpeggio",
    leadSound: "harp",
  },
  {
    id: "deck-the-halls",
    title: "Deck the Halls",
    credit: "Traditional Welsh tune · Nos Galan",
    description: "The Welsh dance tune over a repeating dominant bell and a light stride bass.",
    source: carolBookPage(6),
    meter: "4/4",
    division: 2,
    bpm: 155,
    melody: `A4:3/2 G4:1/2 F#4 E4 | D4 E4 F#4 D4 | E4:1/2 F#4:1/2 G4:1/2 E4:1/2 F#4:3/2 E4:1/2 | D4 C#4 D4:2 |
      E4:3/2 F#4:1/2 G4 E4 | F#4:3/2 G4:1/2 A4 E4 | F#4:1/2 G4:1/2 A4 B4:1/2 C#5:1/2 D5 | C#5 B4 A4:2 |
      A4:3/2 G4:1/2 F#4 E4 | D4 E4 F#4 D4 | B4:1/2 B4:1/2 B4:1/2 B4:1/2 A4:3/2 G4:1/2 | F#4 E4 D4:2`,
    bars: 12,
    harmony: "D D A D A D Bm:D A D D G:D D",
    pattern: "stride",
    counter: { name: "Offbeat bells", sound: "music box", volume: .38, notes: repeatPhrase("_ A4", 24) },
  },
  {
    id: "jingle-bells",
    title: "Jingle Bells",
    credit: "James Lord Pierpont",
    description: "The familiar chorus over plucked bass and ringing offbeats.",
    source: carolBookPage(13),
    meter: "4/4",
    division: 2,
    bpm: 155,
    melody: `B4 B4 B4:2 | B4 B4 B4:2 | B4 D5 G4:3/2 A4:1/2 | B4:4 |
      C5 C5 C5:3/2 C5:1/2 | C5 B4 B4 B4:1/2 B4:1/2 | B4 A4 A4 B4 | A4:2 D5:2 |
      B4 B4 B4:2 | B4 B4 B4:2 | B4 D5 G4:3/2 A4:1/2 | B4:4 |
      C5 C5 C5:3/2 C5:1/2 | C5 B4 B4 B4:1/2 B4:1/2 | D5 D5 C5 A4 | G4:2 _:2`,
    bars: 16,
    harmony: "G G G G C C:G D G:D G G G G C C:G D G",
    pattern: "bells",
  },
  {
    id: "we-wish-you",
    title: "We Wish You a Merry Christmas",
    credit: "Traditional English carol",
    description: "The opening greeting and the answering phrase over a simple waltz bass.",
    source: carolBookPage(20),
    meter: "3/4",
    division: 2,
    bpm: 155,
    melody: `D4 | G4 G4:1/2 A4:1/2 G4:1/2 F#4:1/2 | E4 C4 E4 | A4 A4:1/2 B4:1/2 A4:1/2 G4:1/2 |
      F#4 D4 D4 | B4 B4:1/2 C5:1/2 B4:1/2 A4:1/2 | G4 E4 D4:1/2 D4:1/2 | E4 A4 F#4 |
      G4:2 D4 | G4 G4 G4 | F#4:2 F#4 | G4 F#4 E4 |
      D4:2 A4 | B4 A4:1/2 A4:1/2 G4 | D5 D4 D4:1/2 D4:1/2 | E4 A4 F#4 |
      G4:2`,
    bars: 16,
    pickup: 1,
    harmony: "G C A D Bm Em A:D G G D Em D G G A:D G",
    pattern: "waltz",
  },
  {
    id: "hark-the-herald",
    title: "Hark! The Herald Angels Sing",
    credit: "Felix Mendelssohn",
    description: "The hymn’s opening strain and closing refrain, with a plucked bass.",
    source: carolBookPage(9),
    meter: "4/4",
    division: 2,
    bpm: 131,
    melody: `D4 G4 G4:3/2 F#4:1/2 | G4 B4 B4 A4 | D5 D5 D5:3/2 C5:1/2 | B4 A4 B4:2 |
      D4 G4 G4:3/2 F#4:1/2 | G4 B4 B4 A4 | D5 A4 A4:3/2 G4:1/2 | F#4 E4 D4:2 |
      E5 E5 E5 D5 | C5 B4 C5:2 | A4 B4:1/2 C5:1/2 D5:3/2 G4:1/2 | G4 A4 B4:2 |
      E5:3/2 E5:1/2 E5 D5 | C5 B4 C5:2 | A4 B4:1/2 C5:1/2 D5:3/2 G4:1/2 | G4 A4 G4:2`,
    bars: 16,
    harmony: "G G D G G G D D C C D:G G C C D:G G",
    pattern: "sparse",
    leadSound: "harp",
  },
  {
    id: "il-est-ne",
    title: "Il est né, le divin Enfant",
    credit: "Traditional French carol",
    description: "A French dance carol over an open-fifth bass, with a short turn back to the opening.",
    source: carolBookPage(10),
    meter: "4/4",
    division: 2,
    bpm: 143,
    melody: `D4 G4 G4 B4:1/2 G4:1/2 | D4 G4 G4:2 | G4 G4:1/2 A4:1/2 B4 C5:1/2 B4:1/2 | A4 G4 A4:1/2 F#4:1/2 D4 |
      A4 D5 G4:2 | B4 C5 D5 C5:1/2 B4:1/2 | C5 E5 D5:2 | B4 C5 D5 E5:1/2 D5:1/2 |
      C5 B4 B4 A4 | C5 B4 A4:2 | G4:4`,
    bars: 11,
    harmony: "G G G D D:G G C G D D G",
    pattern: "march",
    leadSound: "harp",
  },
  {
    id: "o-holy-night",
    title: "O Holy Night",
    credit: "Adolphe Adam",
    description: "The high, sweeping final phrases from Adam’s cantique de Noël.",
    source: "https://imslp.org/wiki/Cantique_de_No%C3%ABl_(Adam,_Adolphe)",
    meter: "6/8",
    division: 3,
    bpm: 68,
    melody: `F#5:3 | E5:3/2 _ A4:1/2 | D5:3 | _ _:1/2 C#5 B4:1/2 |
      A4:3 | _:1/2 _:1/2 A4:1/2 B4 A4:1/2 | A4:3 | _ _:1/2 D5:3/2 |
      E5:3 | _ _:1/2 A4:3/2 | F#5:3 | _:3/2 E5:3/2 |
      D5:3/2 _ _:1/2 | C#5:3/2 D5 E5:1/2 | D5:3`,
    bars: 15,
    harmony: "D A D A E A A G A D A D G A D",
    pattern: "sparse",
    leadSound: "harp",
  },
  {
    id: "good-king-wenceslas",
    title: "Good King Wenceslas",
    credit: "Tempus adest floridum · traditional",
    description: "The spring tune from Piae Cantiones, with a processional harp bass.",
    source: "https://s9.imslp.org/files/imglnks/usimg/d/d8/IMSLP86194-PMLP176289-Woodward-CowleyCarolBook-1922.pdf#page=19",
    meter: "4/4",
    division: 2,
    bpm: 142,
    melody: `G4 G4 G4 A4 | G4 G4 D4:2 | E4 D4 E4 F#4 | G4:2 G4:2 |
      D5 C5 B4 A4 | B4 A4 G4:2 | E4 D4 E4 F#4 | G4:2 G4:2 |
      D4 D4 E4 F#4 | G4 G4 A4:2 | D5 C5 B4 A4 | G4:2 C5:2 |
      G4:4`,
    bars: 13,
    harmony: "G G Am:D G G D:G Am:D G D G G D:C G",
    pattern: "march",
    leadSound: "harp",
  },
  {
    id: "rocking-carol",
    title: "Rocking Carol",
    credit: "Traditional Czech carol",
    description: "The Czech lullaby rocks over two recurring notes and a few low harmonic turns.",
    source: carolBookPage(17),
    meter: "4/4",
    division: 2,
    bpm: 128,
    melody: `G4 B4 D5 D5 | E5 E5:1/2 C#5:1/2 D5:2 | E5 E5:1/2 C#5:1/2 D5:2 | C5 C5:1/2 A4:1/2 B4 B4:1/2 G4:1/2 |
      A4 A4:1/2 F#4:1/2 G4:2 | B4 D5 C5 B4 | A4 B4 A4:1/2 F#4:1/2 D4 | B4 D5 C5 B4 |
      A4 B4 A4:1/2 F#4:1/2 D4 | G4 B4 D5 D5 | E5 E5:1/2 C#5:1/2 D5:2 | C5 C5:1/2 A4:1/2 B4 B4:1/2 G4:1/2 |
      A4 A4:1/2 F#4:1/2 G4:2`,
    bars: 13,
    harmony: "G A:D A:D C G:D G D G D G A:D C G:D",
    pattern: "pulse",
    leadSound: "harp",
    counter: { name: "Rocking fifth", sound: "harp", volume: .43, notes: repeatPhrase("G3:2 D4:2", 13) },
  },
  {
    id: "joy-to-the-world",
    title: "Joy to the World",
    credit: "Lowell Mason · Antioch",
    description: "The descending scale and final rejoicing strain, with a ringing bass.",
    source: carolBookPage(13),
    meter: "4/4",
    division: 2,
    bpm: 174,
    melody: `D5:2 C#5:3/2 B4:1/2 | A4:3 G4 | F#4:2 E4:2 | D4:3 A4 |
      B4:3 B4 | C#5:3 C#5 | D5:4 | _:3 D5 |
      F#4 F#4 F#4 F#4:1/2 G4:1/2 | A4:3 G4:1/2 F#4:1/2 | E4 E4 E4 E4:1/2 F#4:1/2 | G4:3 F#4:1/2 E4:1/2 |
      D4 D5 _ B4 | A4:3/2 G4:1/2 F#4 G4 | F#4:2 E4:2 | D4:4`,
    bars: 16,
    harmony: "D D A D:A G A D D D D A A D D A D",
    pattern: "bells",
  },
  {
    id: "away-in-a-manger",
    title: "Away in a Manger",
    credit: "William James Kirkpatrick · Cradle Song",
    description: "A gentle lullaby in three, with a lightly rolled harp accompaniment.",
    source: carolBookPage(3),
    meter: "3/4",
    division: 2,
    bpm: 116,
    melody: `D4 | G4 G4 A4:1/2 B4:1/2 | G4 G4 B4:1/2 C5:1/2 | D5 D5 E5 |
      C5:2 A4:1/2 B4:1/2 | C5 C5 D5 | B4 B4 G4:1/2 B4:1/2 | A4 E4 G4 |
      F#4:2 D4 | G4 G4 A4:1/2 B4:1/2 | G4 G4 B4:1/2 C5:1/2 | D5 D5 E5 |
      C5:2 A4:1/2 B4:1/2 | C5 C5 D5 | B4 B4 G4:1/2 B4:1/2 | A4 E4 F#4 |
      G4:2`,
    bars: 16,
    pickup: 1,
    harmony: "G G G C Am Em D D G G G C Am Em D G",
    pattern: "arpeggio",
    leadSound: "harp",
  },
];

export const CHRISTMAS_PRESETS = arrangements.map(options => arrangeTune(options, 'christmas'));
