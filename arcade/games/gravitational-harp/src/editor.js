import { METERS, MIDI_MIN, MIDI_MAX, SOUNDS, MAX_PLANETS, MAX_STRINGS,
  parseNote, noteLabel, pitchInfo, stringLength, TENSION_MIN, TENSION_MAX } from './music.js';
import { ORBIT_KINDS, DIVISIONS } from './project.js';
import { MAX_YEAR_SECONDS, elements, periodAt } from './orbits.js';
import { button, node, numberInput, textInput, field, grid, select, toggle, paragraph, replaceKeepingFocus } from './ui.js';

const format = (value, places = 2) => new Intl.NumberFormat('en-GB', { maximumFractionDigits: places }).format(value);
const labelCase = value => value[0].toUpperCase() + value.slice(1);
const options = values => values.map(value => ({ key: value, text: labelCase(value) }));
const measure = (main, sub) => node('p', { class: 'measures' }, [node('strong', { text: main }), document.createTextNode(' · ' + sub)]);

function labelledNumber(label, name, value, change, min, max, step = 'any', wide = false, places = 5) {
  return field(label, numberInput(name, value, change, { min, max, step, places }), wide);
}

function advanced(id, summary, content) {
  return node('details', { class: 'advanced', id }, [node('summary', { text: summary }), ...content]);
}

function planetFields(planet, star, actions) {
  const change = key => value => actions.planet(planet.id, { [key]: value });
  const controls = [
    grid(field('Name', textInput('planet-name', planet.name, change('name')), true),
      field('Orbit', select('planet-kind', [
        { key: ORBIT_KINDS[0], text: 'Circle' },
        { key: ORBIT_KINDS[1], text: 'Ellipse' },
        { key: ORBIT_KINDS[2], text: 'Driven spiral' },
      ], planet.kind, change('kind'))),
      labelledNumber(planet.kind === 'ellipse' ? 'Semi-major axis (AU)' : 'Initial radius (AU)',
        'planet-radius', planet.a, change('a'), .12, 6),
      labelledNumber(planet.kind === 'ellipse' ? 'Mean anomaly (°)' : 'Starting angle (°)',
        'planet-phase', planet.phase, change('phase'), 0, 360),
      field('Direction', select('planet-direction', [
        { key: 1, text: 'Anticlockwise' }, { key: -1, text: 'Clockwise' },
      ], planet.direction, value => change('direction')(Number(value))))),
  ];
  if (planet.kind === 'ellipse') {
    controls.push(grid(labelledNumber('Eccentricity', 'planet-eccentricity', planet.e, change('e'), 0, .88),
      labelledNumber('Periapsis angle (°)', 'planet-rotation', planet.rotation, change('rotation'), 0, 360)));
  }
  if (planet.kind === 'spiral') {
    controls.push(grid(labelledNumber('Radial rate (log radius/s)', 'planet-drift', planet.drift, change('drift'), -.055, .055, 'any', true)));
    controls.push(paragraph('Negative rates spiral inward. Positive rates spiral outward.', 'notice'));
  }
  const el = elements(planet, star);
  const time = format(periodAt(planet.a, star), 3) + ' s';
  const period = planet.kind === 'spiral' ? 'Initial period' : 'Period';
  controls.push(measure(period + ' ' + time, planet.kind === 'spiral' && Number.isFinite(el.expiry)
    ? 'Ends at ' + format(el.expiry, 1) + ' s' : el.e ? 'Periapsis ' + format(el.a * (1 - el.e), 3) + ' AU' : 'Circular motion'));
  controls.push(node('div', { class: 'row' }, [
    paragraph('Drag the planet to position it.', 'notice'),
    button('Remove', 'remove', () => actions.remove('planet', planet.id), { id: 'remove-planet', 'aria-label': 'Remove planet' }),
  ]));
  return controls;
}

function stringFields(string, star, actions) {
  const pitch = pitchInfo(string, star);
  const change = key => value => actions.string(string.id, { [key]: value });
  const tune = (value, input) => {
    const midi = parseNote(value);
    if (midi < MIDI_MIN || midi > MIDI_MAX || !Number.isInteger(midi)) {
      input.value = noteLabel(string.midi);
      actions.warn('Choose a note between A1 and A6, such as F♯4 or Bb4.');
      return;
    }
    actions.string(string.id, { midi, tuningLocked: true });
  };
  const coords = (a, axis) => labelledNumber(a.toUpperCase() + ' ' + axis + ' (AU)',
    'anchor-' + a + '-' + axis, string[a][axis], value => actions.string(string.id, { [a]: { ...string[a], [axis]: value } }), -10, 10);
  const cents = Math.abs(pitch.cents) >= .05
    ? ' (' + (pitch.cents > 0 ? '+' : '−') + format(Math.abs(pitch.cents), 1) + '¢)' : '';
  const audible = pitch.frequency >= 18 && pitch.frequency < 19_000;
  return [
    measure(format(pitch.frequency, 2) + ' Hz' + cents, format(stringLength(string, star), 3) + ' m' + (audible ? '' : ' · outside common audio range')),
    grid(field('Tune to note', textInput('string-note', noteLabel(string.midi), tune, { maxLength: 4, spellcheck: false, autocomplete: 'off' })),
      field('Sound', select('string-sound', options(SOUNDS), string.sound, change('sound'))),
      labelledNumber('Diameter (mm)', 'string-diameter', string.diameter, change('diameter'), .08, 4),
      labelledNumber('Tension (N)', 'string-tension', string.tension, value => actions.string(string.id, { tension: value, tuningLocked: false }), TENSION_MIN, TENSION_MAX, 'any', false, 10)),
    toggle('string-lock', 'Keep pitch when the length changes', string.tuningLocked,
      value => actions.string(string.id, value ? { tuningLocked: true, midi: Math.min(MIDI_MAX, Math.max(MIDI_MIN, pitch.midi)) } : { tuningLocked: false })),
    advanced('string-advanced', 'Anchors and material', [
      grid(coords('a', 'x'), coords('a', 'y'), coords('b', 'x'), coords('b', 'y'),
        field('Material', select('string-material', options(['nylon', 'steel']), string.material, change('material')), true)),
    ]),
    node('div', { class: 'row' }, [
      button('Pluck string', 'action', () => actions.previewString(string.id), { id: 'preview-string' }),
      button('Remove', 'remove', () => actions.remove('string', string.id), { id: 'remove-string', 'aria-label': 'Remove string' }),
    ]),
    paragraph('Select the string on the diagram to drag its anchors.', 'notice'),
  ];
}

export function renderOrbits(container, scene, section, selection, actions) {
  const subtabs = [['planets', 'Planets'], ['strings', 'Strings'], ['star', 'Star']];
  const tabs = node('div', { class: 'subsections', role: 'group', 'aria-label': 'System sections' }, subtabs.map(([id, label]) =>
    button(label, '', () => actions.section(id), { id: 'orbit-section-' + id, 'aria-pressed': section === id })));
  if (section === 'star') {
    const { mass, yearSeconds, metresPerUnit } = scene.star;
    replaceKeepingFocus(container, [tabs,
      grid(labelledNumber('Mass (M☉)', 'star-mass', mass, value => actions.star({ mass: value }), .05, 30),
        labelledNumber('Reference year (s)', 'star-year', yearSeconds, value => actions.star({ yearSeconds: value }), .001, MAX_YEAR_SECONDS),
        labelledNumber('Acoustic scale (m per AU)', 'string-scale', metresPerUnit, value => actions.star({ metresPerUnit: value }), .001, 6, 'any', true)),
      paragraph('The reference year sets the time compression. The acoustic scale sets the length used to tune strings.', 'notice'),
      button('New empty system', 'action', actions.emptySystem, { id: 'new-system' }),
    ]);
    return;
  }
  const planetary = section === 'planets';
  const label = planetary ? 'Planet' : 'String';
  const type = planetary ? 'planet' : 'string';
  const objects = scene[section];
  const current = objects.find(item => item.id === selection?.id) ?? objects[0];
  const descriptions = objects.map((item, i) => ({ key: item.id, text: planetary
    ? item.name : pitchInfo(item, scene.star).label + ' · String ' + (i + 1) }));
  const chooser = field(label, select('pick-' + type, descriptions, current?.id, id => actions.select(type, id)));
  chooser.lastChild.disabled = !current;
  const upper = node('div', { class: 'object-controls' }, [chooser,
    button('Add ' + type, 'action', () => actions.add(type), { id: 'add-' + type, disabled: objects.length >= (planetary ? MAX_PLANETS : MAX_STRINGS) })]);
  const inputs = current ? (planetary ? planetFields(current, scene.star, actions) : stringFields(current, scene.star, actions))
    : [paragraph('Add a ' + type + ' to start.', 'notice')];
  replaceKeepingFocus(container, [tabs, upper, ...inputs]);
}

export function renderScoreControls(container, score, selected, dirty, actions) {
  const activePart = score.parts.find(part => part.id === selected) ?? score.parts[0];
  const update = key => value => actions.update({ [key]: value });
  const configure = key => value => actions.configure({ [key]: value });
  const part = key => value => actions.part(activePart.id, { [key]: value });
  const parts = score.parts.map(item => ({ key: item.id, text: item.name }));
  const settings = grid(
    field('Title', textInput('score-title', score.title, update('title')), true),
    labelledNumber('Tempo (BPM)', 'score-tempo', score.bpm, update('bpm'), 30, 240, 1),
    field('Metre', select('score-meter', Object.keys(METERS), score.meter, value => actions.configure({
      meter: value, division: value === '6/8' ? 3 : score.meter === '6/8' ? 2 : score.division,
    }))),
    labelledNumber('Bars', 'score-bars', score.bars, configure('bars'), 1, 16, 1),
    field('Steps per beat', select('score-division', DIVISIONS, score.division, value => configure('division')(Number(value)))),
  );
  const partMenu = node('div', { class: 'object-controls' }, [
    field('Part', select('pick-part', parts, activePart.id, actions.pickPart)),
    button('Add part', 'action', actions.add, { id: 'add-part', disabled: parts.length >= 4 }),
  ]);
  const partInputs = grid(
    field('Part name', textInput('part-name', activePart.name, part('name'))),
    field('Sound', select('part-sound', options(SOUNDS), activePart.sound, part('sound'))),
  );
  const volume = labelledNumber('Part level (%)', 'part-volume', Math.round(activePart.volume * 100), value => part('volume')(value / 100), 5, 100, 1);
  const layoutControls = advanced('score-advanced', 'Part mix and layout', [
    grid(volume, toggle('part-mute', 'Mute part', activePart.muted, part('muted')),
      field('Orbit layout', select('score-layout', [
        { key: 'auto', text: 'Auto · fewest objects' },
        { key: 'single', text: 'One planet' },
        { key: 'layers', text: 'Separate periods' },
      ], score.layout, update('layout')), true)),
    node('div', { class: 'row' }, [
      button('Clear notes', 'action', () => actions.clear(activePart.id), { id: 'clear-part', disabled: activePart.notes.length === 0 }),
      button('Remove part', 'remove', () => actions.remove(activePart.id), { id: 'remove-part', disabled: parts.length <= 1 }),
    ]),
  ]);
  const notes = score.parts.reduce((n, item) => n + (item.muted ? 0 : item.notes.length), 0);
  replaceKeepingFocus(container, [
    settings,
    paragraph('Parts', 'field-rule'),
    partMenu, partInputs, layoutControls,
    button(dirty ? 'Build orbits' : 'Show orbits', 'main-action', actions.build, { id: 'build-score', disabled: notes === 0 }),
    ...(dirty ? [paragraph(notes ? 'Build to play this score.' : 'Add your first pluck on the grid.', 'notice')] : []),
  ]);
}
