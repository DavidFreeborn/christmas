import { arrangeTune, repeatPhrase } from './arrangement.js';
import { MODERN_CHRISTMAS } from './modern-christmas.js';
import { PARTY_GROOVES } from './party-grooves.js';

const nutcracker = 'https://imslp.org/wiki/The_Nutcracker_(ballet),_Op.71_(Tchaikovsky,_Pyotr)';
const carolBookPage = page => 'https://www.pghardy.net/tunebooks/pgh_xmas_tunebook.pdf#page=' + page;

const arrangements = [
  {
    id: 'jingle-bells-swing',
    title: 'Jingle Bells Swing',
    credit: 'James Lord Pierpont · swing setting',
    description: 'The chorus with long-short eighth notes, walking bass and harp accents on beats two and four.',
    source: carolBookPage(13),
    bpm: 164,
    division: 3,
    bars: 16,
    melody: `B4 B4 B4:2 | B4 B4 B4:2 | B4 D5 G4:5/3 A4:1/3 | B4:3 D5:2/3 B4:1/3 |
      C5 C5 C5:5/3 C5:1/3 | C5 B4 B4 B4:2/3 B4:1/3 | B4 A4 A4 B4 | A4:2 D5:2 |
      B4 B4 B4:2 | B4 B4 B4:2 | B4 D5 G4:5/3 A4:1/3 | B4:3 D5:2/3 B4:1/3 |
      C5 C5 C5:5/3 C5:1/3 | C5 B4 B4 B4:2/3 B4:1/3 | D5 D5 C5 A4 | G4:3 _:1`,
    counter: {
      name: 'Walking bass',
      sound: 'felt',
      volume: .67,
      notes: `G2 B2 D3 F3 | G2 B2 D3 G3 | G2 B2 D3 F3 | G2 D3 F3 F#3 |
        C3 E3 G3 Bb3 | C3 E3 G3 B2 | A2 C3 D3 F#3 | D3 F#3 A3 F#3 |
        G2 B2 D3 F3 | G2 B2 D3 G3 | G2 B2 D3 F3 | G2 D3 F3 F#3 |
        C3 E3 G3 Bb3 | C3 E3 G3 E3 | D3 A3 C4 F#3 | G2 D3 E3 F3`,
    },
    harmony: 'G7 G7 G7 G7 C7 C7 D7 D7 G7 G7 G7 G7 C7 C7 D7 G',
    pattern: 'backbeat',
    supportName: 'Harp accents',
    supportSound: 'harp',
    supportLevel: .28,
  },
  {
    id: 'trepak',
    title: 'Trepak',
    credit: 'Pyotr Ilyich Tchaikovsky · The Nutcracker',
    description: 'The fast dance theme returns an octave higher over accented offbeats.',
    source: nutcracker,
    bpm: 160,
    meter: '2/4',
    division: 4,
    bars: 16,
    melody: `G5:.5 G5:.25 F#5:.25 G5:.5 G5:.5 | E5:.5 D5:.5 C5:.5 E5:.5 |
      D5:.5 D5:.25 C#5:.25 D5:.5 D5:.5 | B4:.5 A4:.5 G4:.5 B4:.25 D5:.25 |
      A4:.5 A4:.25 D5:.25 G4:.5 G4:.25 D5:.25 | F#4:.5 F#4:.25 D5:.25 A4:.5 A4:.25 D5:.25 |
      B4:.5 B4:.25 D5:.25 G4:.5 G4:.25 D5:.25 | A4:.5 G4:.5 A4:.25 D5:.25 E5:.25 F#5:.25 |
      G6:.5 G6:.25 F#6:.25 G6:.5 G6:.5 | E6:.5 D6:.5 C6:.5 E6:.5 |
      D6:.5 D6:.25 C#6:.25 D6:.5 D6:.5 | B5:.5 A5:.5 G5:.5 B5:.25 D6:.25 |
      A5:.5 A5:.25 D6:.25 G5:.5 G5:.25 D6:.25 | F#5:.5 F#5:.25 D6:.25 A5:.5 A5:.25 D6:.25 |
      B5:.5 B5:.25 D6:.25 A5:.5 A5:.25 D6:.25 | G5:.5 E5:.5 G5`,
    harmony: 'G C D7 G D7:G D7 G D7 G C D7 G D7:G D7 G:D7 G',
    pattern: 'march',
    leadSound: 'harp',
    supportName: 'Dance bass',
    supportLevel: .68,
  },
  {
    id: 'up-on-the-housetop',
    title: 'Up on the Housetop',
    credit: 'Benjamin Russell Hanby',
    description: 'A bright gallop with a stripped-back stride bass and descending roof-bell answers.',
    source: 'https://www.dulcimer.net/wp-content/uploads/2017/04/up_on_the_house_top.pdf',
    bpm: 149,
    bars: 16,
    melody: `D5 D5:.5 E5:.5 D5 B4:.5 A4:.5 | G4 B4 D5:2 | E5 E5 D5 B4 | A4 D5 D5:2 |
      D5 D5:.5 E5:.5 D5 B4:.5 A4:.5 | G4 B4 D5:2 | E5 E5:.5 E5:.5 D5:.5 D5:.5 B4 | A4 D5 G4:2 |
      C5 C5 E5:2 | D5 D5:.5 D5:.5 B4:2 | A4 C5 C5:2 | B4 D5:.5 D5:.5 G4 B4 |
      D5 D5:.5 E5:.5 D5 B4 | C5 D5 E5 _ | D5 D5:.5 E5:.5 D5:.5 D5:.5 B4 | A4 D5 G4 _`,
    harmony: 'G G C:G D7 G G C:G D7:G C G/B Am G G7 C G D7:G',
    pattern: 'stride',
    counter: {
      name: 'Roof bells',
      volume: .33,
      sound: 'music box',
      notes: `_:6 G5:.5 F#5:.5 E5:.5 D5:.5 | _:6 A5:.5 F#5:.5 E5:.5 D5:.5 |
        _:6 G5:.5 F#5:.5 E5:.5 D5:.5 | _:6 B5:.5 A5:.5 G5:.5 D5:.5 |
        _:2 G5:.5 E5:.5 D5 | _:2 G5:.5 D5:.5 B4 | _:2 E5:.5 C5:.5 A4 | _:4 |
        _:4 | _:3 E6:.5 C6:.5 | _:4 | _:3 G5:.5 D5:.5`,
    },
  },
  {
    id: 'snowball-boogie',
    title: 'Snowball Boogie',
    credit: 'Original twelve-bar shuffle',
    description: 'A rolling boogie bass under blue notes and swung eighths.',
    bpm: 156,
    division: 3,
    bars: 12,
    melody: `_:2/3 D5:1/3 E5 G5:2/3 E5:1/3 D5:2/3 B4:1/3 |
      D5:2/3 E5:1/3 F5:2/3 F#5:1/3 G5:1/3 _:2/3 D5 |
      G5 G5:2/3 F5:1/3 D5:2/3 B4:1/3 D5 |
      G4:2/3 B4:1/3 D5:2/3 F5:1/3 E5:2/3 D5:1/3 B4 |
      _:2/3 C5:1/3 E5 G5:2/3 A5:1/3 Bb5:2/3 A5:1/3 |
      G5:2/3 E5:1/3 C5:2/3 E5:1/3 G5:1/3 _:2/3 E5 |
      _:2/3 D5:1/3 E5 G5:2/3 E5:1/3 D5:2/3 B4:1/3 |
      D5:2/3 E5:1/3 F5:2/3 F#5:1/3 G5:1/3 _:2/3 B5 |
      A5:2/3 F#5:1/3 D5:2/3 F#5:1/3 A5:2/3 C6:1/3 A5 |
      G5:2/3 E5:1/3 C5:2/3 E5:1/3 Bb5:2/3 G5:1/3 E5 |
      G5:2/3 F5:1/3 D5:2/3 B4:1/3 G4 G5 |
      F#5:2/3 E5:1/3 D5:2/3 C5:1/3 A4:2/3 C5:1/3 D5`,
    counter: {
      name: 'Boogie bass',
      sound: 'felt',
      volume: .73,
      notes: `G2+D3 G2+E3 G2+F3 G2+E3 | G2+D3 G2+E3 G2+F3 G2+E3 |
        G2+D3 G2+E3 G2+F3 G2+E3 | G2+D3 G2+E3 G2+F3 G2+E3 |
        C3+G3 C3+A3 C3+Bb3 C3+A3 | C3+G3 C3+A3 C3+Bb3 C3+A3 |
        G2+D3 G2+E3 G2+F3 G2+E3 | G2+D3 G2+E3 G2+F3 G2+E3 |
        D3+A3 D3+B3 D3+C4 D3+B3 | C3+G3 C3+A3 C3+Bb3 C3+A3 |
        G2+D3 G2+E3 G2+F3 G2+E3 | D3+A3 D3+B3 D3+C4 D3+F#3`,
    },
    leadSound: 'harp',
  },
  {
    id: 'twelve-days',
    title: 'The Twelve Days of Christmas',
    credit: 'Traditional · Frederic Austin’s version',
    description: 'The five-gift verse, with a ringing chord for each attack of the gold-rings phrase.',
    source: 'https://imslp.org/wiki/12_Days_of_Christmas_(Austin,_Frederic)',
    bpm: 149,
    bars: 9,
    pickup: 1,
    melody: `D4:.5 D4:.5 | D4 G4:.5 G4:.5 G4 G4:.5 G4:.5 | A4:.5 B4:.5 C5:.5 A4:.5 B4:1.5 _:.5 |
      D5+A5:2 E5+A5:.5 C#5+G5:1.5 | D5+F#5+A5:3 _ |
      D5:.5 C5:.5 B4:.5 A4:.5 G4 | C5 E4 G4 | A4:.5 G4:.5 F#4:.5 E4:.5 D4 B4:.5 C5:.5 |
      D5 E5:.5 C5:.5 B4:.5 G4:.5 A4 | G4:2 _:3`,
    counter: {
      name: 'Gift march',
      sound: 'felt',
      volume: .65,
      notes: `G2 D3 G3+B3 D3 | D3 F#3+A3 G2 D3 | D3:2 A2 C#4 | D3:2 A3 D4 |
        G2 D3 G3 | C3 G3 E4 | D3 A3 F#3+A3 D3 | G2 C3 B3+D4 D3 |
        G2 D3+G3 B3+D4 G2:2 _`,
    },
  },
  {
    id: 'mozarts-sleigh-ride',
    title: 'Mozart’s Sleigh Ride',
    credit: 'Wolfgang Amadeus Mozart · K. 605',
    description: 'The sleigh-ride trio with three-beat accompaniment and high bell taps.',
    source: 'https://www.flutetunes.com/tunes.php?id=207',
    bpm: 177,
    meter: '3/4',
    bars: 8,
    melody: `F5:2 A5:.5 F5:.5 | E5 G5 Bb5 | Bb5:2 G5:.5 E5:.5 | F5 A5 C6 |
      C6:2 A5:.5 F5:.5 | E5 G5 Bb5 | Bb5:2 G5:.5 E5:.5 | F5:3`,
    harmony: 'F C7/G C7 F F C7/G C7 F',
    pattern: 'waltz',
    counter: {
      name: 'Sleigh bells',
      sound: 'music box',
      volume: .39,
      notes: `_:1 C6:.5 A5:.5 C6 | _:1 C6:.5 Bb5:.5 C6 | _:1 C6:.5 Bb5:.5 C6 | F6:3 |
        _:1 C6:.5 A5:.5 C6 | _:1 C6:.5 Bb5:.5 C6 | _:1 C6:.5 Bb5:.5 C6 | F6:3`,
    },
    leadSound: 'harp',
  },
  {
    id: 'march-of-the-toys',
    title: 'March of the Toys',
    credit: 'Victor Herbert · Babes in Toyland',
    description: 'The toy march’s clipped main theme over its chromatic bass, with a short cadence.',
    source: 'https://www.sfsma.org/march-of-the-toys/',
    bpm: 114,
    meter: '6/8',
    division: 3,
    bars: 8,
    leadName: 'Toy march',
    melody: `E5:.5 _:1 E5:1.5 | _:1.5 D5:.5 C5:.5 D5:.5 |
      E5:.5 _:.5 F5:.5 E5:1.5 | _:1.5 D5:.5 C5:.5 D5:.5 |
      E5:.5 _:.5 A5:.5 E5:1.5 | _:1.5 C5:.5 B4:.5 C5:.5 |
      A4+A5:1.5 C5+E5:1.5 | B4+E5:1.5 A4+E5:1.5`,
    counter: {
      name: 'Toy soldiers',
      sound: 'felt',
      volume: .71,
      notes: `A2+A3:1.5 E2+E3:1.5 | F#2+F#3:1.5 G#2+G#3:1.5 |
        A2+A3:1.5 E2+E3:1.5 | F#2+F#3:1.5 G#2+G#3:1.5 |
        A2+A3:1.5 E2+E3:1.5 | F#2+F#3:1.5 G#2+G#3:1.5 |
        A2+A3:1.5 D3+A3:1.5 | E2+E3:1.5 A2+A3:1.5`,
    },
  },
  {
    id: 'go-tell-it',
    title: 'Go Tell It on the Mountain',
    credit: 'Traditional African American spiritual',
    description: 'A repeating bass figure and syncopated harp chords give the spiritual a springing backbeat.',
    source: carolBookPage(8),
    bpm: 153,
    division: 4,
    bars: 16,
    leadSound: 'harp',
    melody: `B4:2 B4:.75 A4:.25 G4:.75 E4:.25 | D4:2 G4:2 |
      A4:.5 A4 A4:.5 G4 A4 | B4 D5 E5 D5 |
      B4:2 B4:.75 A4:.25 G4:.75 E4:.25 | D4:2 G4:1.5 A4:.5 | B4 B4 A4:.75 G4:.25 A4 | G4:3 G4 |
      B4 D5 D5 E5 | D5 B4:2 G4 | A4 A4 G4 A4 | B4:3 G4 |
      B4 D5 D5 E5 | D5 B4:2 G4 | A4 A4 G4 E4 | D4:2 C5:2`,
    counter: {
      name: 'Rocking bass',
      sound: 'felt',
      volume: .67,
      notes: `G2:2 D3:2 | G2:2 D3:2 | D3:2 A2:2 | G2:2 D3:2 |
        G2:2 D3:2 | G2:2 D3:2 | D3:2 A2:2 | G2:2 D3:2 |
        G2:2 D3:2 | G2:2 D3:2 | D3:2 A2:2 | G2:2 D3:2 |
        G2:2 D3:2 | G2:2 D3:2 | A2:2 E3:2 | D3:2 A2:2`,
    },
    harmony: 'G G D7 G G G G:D7 G G G D7 G G G Am D7',
    pattern: 'backbeat',
    supportName: 'Harp backbeat',
    supportSound: 'harp',
    supportLevel: .3,
  },
  {
    id: 'jolly-saint-nicholas',
    title: 'Jolly Old Saint Nicholas',
    credit: 'Traditional American song',
    description: 'A quick two-step with little carillon answers to the repeated notes.',
    source: 'https://trillian.mit.edu/~jc/music/abc/mirror/www.stephenmerrony.co.uk/Jolly_Old_Saint_Nicholas.abc',
    bpm: 147,
    meter: '2/4',
    bars: 16,
    melody: `D5:.5 D5:.5 D5:.5 D5:.5 | C5:.5 C5:.5 C5 | Bb4:.5 Bb4:.5 Bb4:.5 Bb4:.5 | D5:2 |
      G4:.5 G4:.5 G4:.5 G4:.5 | F4:.5 F4:.5 Bb4 | A4:.5 Bb4:.5 C5:.5 D5:.5 | C5:2 |
      D5:.5 D5:.5 D5:.5 D5:.5 | C5:.5 C5:.5 C5 | Bb4:.5 Bb4:.5 Bb4:.5 Bb4:.5 | D5:2 |
      G4:.5 G4:.5 G4:.5 G4:.5 | F4:.5 F4:.5 Bb4 | C5:.5 Bb4:.5 C5:.5 D5:.5 | Bb4:2`,
    harmony: 'Bb F7 Gm Bb/D Eb Bb F7 F7 Bb F7 Gm Bb/D Eb Bb F7 Bb',
    pattern: 'polka',
    counter: {
      name: 'Carillon',
      volume: .35,
      sound: 'music box',
      notes: `_:7 F5:.5 D5:.5 | _:7 A5:.5 F5:.5 | _:7 F5:.5 D5:.5 | _:7 F5:.5 Bb5:.5`,
    },
  },
  {
    id: 'gloucestershire-wassail',
    title: 'Gloucestershire Wassail',
    credit: 'Traditional English wassail',
    description: 'A brisk three-beat wassail with a recurring A drone and a few changing bass notes.',
    source: 'https://glostrad.com/wassail-song-coll-vaughan-williams/',
    bpm: 186,
    meter: '3/4',
    bars: 16,
    pickup: 1,
    melody: `A4 | D5:2 D5 | D5 E5 F#5 | G5 F#5 E5 | F#5 A5 A5 |
      G5 E5 E5 | E5 F#5 G5 | F#5:.5 E5:.5 D5:.5 E5:.5 F#5 | E5:2 G5 |
      F#5:.5 E5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 | A5:2 A5:.5 G5:.5 | F#5 D5 F#5 | E5:2 D5:.5 E5:.5 |
      F#5:2 E5:.5 F#5:.5 | G5:2 F#5 | E5 D5 C#5 | D5:2`,
    harmony: 'D D A7 D Em A7 D A7 D A7 D A7 D G A7 D',
    pattern: 'pulse',
    leadSound: 'harp',
    supportName: 'Wassail bass',
    supportLevel: .66,
    counter: { name: 'Wassail drone', sound: 'harp', volume: .43, notes: repeatPhrase('_ A3:2', 16) },
  },
  {
    id: 'kling-glockchen',
    title: 'Kling, Glöckchen',
    credit: 'Traditional German carol',
    description: 'A German bell carol with a quick sixteenth-note refrain and a jaunty bass.',
    source: 'https://www.kinder-wollen-singen.de/lieder/kling-gloeckchen-klingelingeling/',
    bpm: 140,
    meter: '2/4',
    division: 4,
    bars: 16,
    melody: `C5 A4:.5 Bb4:.5 | C5:.25 D5:.25 C5:.25 D5:.25 C5 | Bb4 G4:.5 C5:.5 | A4:2 |
      G4:.5 G4:.5 A4:.5 F4:.5 | A4 G4 | Bb4:.5 Bb4:.5 C5:.5 G4:.5 | Bb4 A4 |
      G4:.5 G4:.5 A4:.5 B4:.5 | C5 G4 | A4:.5 D5:.5 C5:.5 B4:.5 | D5 C5 |
      C5 A4:.5 Bb4:.5 | C5:.25 D5:.25 C5:.25 D5:.25 C5 | Bb4 G4:.5 C5:.5 | A4:2`,
    harmony: 'F F C7 F C7 F C7 F G7 C G7 C F F C7 F',
    pattern: 'polka',
    supportName: 'Bell march',
    supportLevel: .62,
  },
  {
    id: 'my-dancing-day',
    title: 'Tomorrow Shall Be My Dancing Day',
    credit: 'Traditional Cornish carol',
    description: 'The opening strain as a quick three-beat dance, with open strings on the offbeats.',
    source: 'https://cornishnationalmusicarchive.co.uk/content/avorrow-korolli-my-a-vynn-tomorrow-shall-be-my-dancing-day/',
    bpm: 188,
    meter: '3/4',
    bars: 16,
    pickup: 1,
    melody: `D4 | G4 F#4 G4 | A4 B4 C5 | D5 C5 B4 | A4:2 B4 |
      G4 F#4 G4 | A4 B4 C5 | D5 C5 B4 | A4:2 B4:.5 C5:.5 |
      D5:2 B4 | C5:2 B4 | A4 G4 B4 | A4:2 D4 |
      G4:2 A4 | B4 C5 D5 | C5 B4 A4 | G4:2`,
    harmony: 'G D G D Em D G D G C D7 D Em G D7 G',
    pattern: 'waltz',
    leadSound: 'harp',
    supportSound: 'harp',
    supportLevel: .59,
  },
  {
    id: 'sweet-chiming-bells',
    title: 'Sweet Chiming Bells',
    credit: 'Traditional Sheffield carol',
    description: 'A Sheffield pub-carol chorus with a two-bar peal over a lighter bass.',
    source: carolBookPage(19),
    bpm: 157,
    bars: 14,
    pickup: 1,
    melody: `D5 | D5:3 D5 | C5 D5 B4 C5 | A4:3 D5 | D5:3 D5 | C5 D5 B4 C5 | A4:3 C5 |
      B4 D5 C5 E5 | D5 G5 E5 C5 | B4:2 A4:2 | G4:3 G4:.5 A4:.5 |
      B4 D5 C5 E5 | D5 G5 E5 C5 | B4:2 A4:2 | G4:3`,
    harmony: 'G Am:G D G Am:G D7 G:C G:C G:D G G:C G:C G:D G',
    pattern: 'pulse',
    counter: {
      name: 'High bells',
      sound: 'music box',
      volume: .38,
      notes: repeatPhrase('D5:2 G5:2 | D5:2 B5:2', 7),
    },
  },
  {
    id: 'auld-lang-syne-ceilidh',
    title: 'Auld Lang Syne',
    credit: 'Traditional Scottish air · ceilidh setting',
    description: 'The familiar Hogmanay tune at dance tempo, with dotted rhythms and a firm bass.',
    source: 'https://www.themorgan.org/collection/Auld-Lang-Syne/6',
    bpm: 146,
    bars: 16,
    pickup: 1,
    melody: `G4 | C5:1.5 B4:.5 C5 E5 | D5:1.5 C5:.5 D5 E5:.5 D5:.5 |
      C5:1.5 C5:.5 E5 G5 | A5:3 A5 | G5:1.5 E5:.5 E5 C5 | D5:1.5 C5:.5 D5 E5:.5 D5:.5 |
      C5:1.5 A4:.5 A4 G4 | C5:3 A5 | G5:1.5 E5:.5 E5 C5 | D5:1.5 C5:.5 D5 A5 |
      G5:1.5 E5:.5 E5 G5 | A5:3 A5 | G5:1.5 E5:.5 E5 C5 | D5:1.5 C5:.5 D5 E5:.5 D5:.5 |
      C5:1.5 A4:.5 A4 G4 | C5:3`,
    harmony: 'C Dm:G7 C F C G7 Am:G7 C C Dm:G7 C F C G7 Am:G7 C',
    pattern: 'drive',
    leadSound: 'harp',
    supportName: 'Ceilidh bass',
    supportLevel: .65,
  },
  {
    id: 'reindeer-polka',
    title: 'Reindeer Polka',
    credit: 'Original Christmas polka',
    description: 'An oom-pah bass, rising bell runs and a bright final gallop.',
    bpm: 159,
    meter: '2/4',
    division: 4,
    bars: 16,
    melody: `F5:.5 E5:.5 F5:.5 A5:.5 | C6 Bb5:.5 A5:.5 |
      G5:.5 A5:.5 G5:.5 E5:.5 | G5 C5:.5 E5:.5 |
      F5:.5 E5:.5 F5:.5 A5:.5 | D6 C6:.5 Bb5:.5 |
      A5:.5 G5:.5 F5:.5 E5:.5 | F5:1.5 C5:.5 |
      Bb5:.5 A5:.5 Bb5:.5 D6:.5 | F6 D6:.5 Bb5:.5 |
      A5:.5 G5:.5 A5:.5 C6:.5 | F6 C6:.5 A5:.5 |
      G5:.25 A5:.25 Bb5:.25 A5:.25 G5:.5 E5:.5 | C5:.25 D5:.25 E5:.25 F5:.25 G5:.5 Bb5:.5 |
      A5:.5 C6:.5 Bb5:.5 G5:.5 | F5+C6:1.5 _:0.5`,
    harmony: 'F F C7 C7 F Bb F:C7 F Bb Bb F F C7 C7 F:C7 F',
    pattern: 'polka',
    supportName: 'Oom-pah bass',
    supportLevel: .72,
    counter: {
      name: 'Bell replies',
      volume: .43,
      notes: `_:3 F6:.5 C6:.5 | _:3 E6:.5 C6:.5 | _:3 F6:.5 D6:.5 | _:3 C6:.5 A5:.5 |
        _:3 F6:.5 D6:.5 | _:3 F6:.5 C6:.5 | _:3 E6:.5 C6:.5 | _:2 F6:.5 C6:.5 F5`,
    },
  },
];

const [opener, ...encores] = arrangements.map(options => arrangeTune(options, 'party'));
export const PARTY_PRESETS = [opener, ...MODERN_CHRISTMAS, ...PARTY_GROOVES, ...encores];
