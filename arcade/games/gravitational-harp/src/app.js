import { clamp, placePlanet, segmentGeometry } from './orbits.js';
import { compileScore, verifyScore } from './compiler.js';
import { MAX_NOTES, METERS, PART_COLOURS, loopTicks, midiFrequency, noteLabel, pitchInfo, stepsPerBar,
  stringFrequency, tickSeconds, tunedString, makeAcousticString } from './music.js';
import { PRESETS, presetScore, emptyScore, changeGrid } from './presets.js';
import { PROJECT_LIMIT, STORAGE, PREFS, firstProject, checkProject, readProject, projectForScore, orbitStudy, newId } from './project.js';
import { HarpAudio } from './audio.js';
import { Transport } from './transport.js';
import { OrbitalStage } from './stage.js';
import { PianoRoll } from './roll.js';
import { renderOrbits, renderScoreControls } from './editor.js';
import { node, icon, button, sliderFill } from './ui.js';
import { observeGarland } from './garland.js';

const $ = id => document.getElementById(id);
const instrument = $('instrument');
const stageWrap = $('stage');
const canvas = $('sky');
const garland = $('garland');
const seek = $('seek');
const volume = $('volume');
const reduceMedia = matchMedia('(prefers-reduced-motion: reduce)');
const workbench = instrument.querySelector('.workbench');
const playlists = {
  standard: PRESETS.filter(preset => !preset.collection),
  christmas: PRESETS.filter(preset => preset.collection === 'christmas'),
  party: PRESETS.filter(preset => preset.collection === 'party'),
};
const requestedCollection = new URLSearchParams(location.search).get('collection');
const linkedCollection = Object.hasOwn(playlists, requestedCollection) ? requestedCollection : null;
const itemsPerPage = 5;

function starterProject() {
  if (linkedCollection) return projectForScore(presetScore(playlists[linkedCollection][0]));
  return firstProject();
}

function restoreProject() {
  try {
    const raw = localStorage.getItem(STORAGE);
    if (raw) {
      if (raw.length > PROJECT_LIMIT) throw new Error('The local project is too large.');
      const stored = JSON.parse(raw);
      const loaded = checkProject(stored);
      const preset = PRESETS.find(piece => piece.id === loaded.score.preset);
      if (!stored.catalogueRevision && preset && JSON.stringify(loaded.score) === JSON.stringify(loaded.builtScore)) {
        return { project: projectForScore(presetScore(preset)), upgradedPreset: true };
      }
      return { project: loaded };
    }
  } catch {
    return { project: starterProject(), recovered: true };
  }
  return { project: starterProject() };
}

function loadPrefs() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(PREFS)) ?? {}; } catch { /* storage is optional */ }
  return {
    volume: Number.isFinite(saved.volume) ? clamp(saved.volume, 0, 100) : 74,
    muted: saved.muted === true, loop: saved.loop !== false,
    decorations: saved.decorations !== false,
    rate: [.5, .75, 1, 1.25, 1.5, 2].includes(saved.rate) ? saved.rate : 1,
  };
}

const initial = restoreProject();
let project = initial.project;
let repertoireCollection = linkedCollection ?? activeCollection();
let repertoirePage = activeRepertoirePage();
let renderedRepertoire = '';

const prefs = loadPrefs();
const undo = [];
const redo = [];
const selectedIds = { planet: null, string: null };
let mode = 'listen';
let orbitSection = 'planets';
let selected = null;
let partId = project.score.parts[0].id;
let editingDrag = null;
let touchTap = null;
let hover = null;
let timer = 0;
let frame = 0;
let pastFrame = -Infinity;
let lastTransportDraw = -Infinity;
let manualFlashes = [];
let saveTimer = 0;
let expanded = false;
let rollFresh = true;
let freeSpan = 30;
let lastRenderNote = '';
let settingSystem = false;
let deferPanel = false;
let deferredRoll = null;
let deferTimer = 0;

const audio = new HarpAudio();
audio.volume(prefs.volume / 100, prefs.muted);
const transport = new Transport(audio, syncTransport);
transport.rate = prefs.rate;
transport.loop = prefs.loop;
const stage = new OrbitalStage(canvas, requestFrame);
const roll = new PianoRoll({ edit: editNote, preview: previewPitch });

function report(message, error = false) {
  const status = $('status');
  status.textContent = message;
  status.classList.toggle('error', error);
}

function setText(el, text) {
  if (el.textContent !== text) el.textContent = text;
}

function scoreTitle() {
  return project.builtScore?.title ?? (project.scene.planets.length || project.scene.strings.length ? 'Free orbits' : 'Empty system');
}

function setLabel(el, label) {
  el.setAttribute('aria-label', label);
  el.title = label;
}

function fillIcons(root = document) {
  for (const element of root.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon);
}

function saveLocally() {
  clearTimeout(saveTimer);
  try {
    localStorage.setItem(STORAGE, JSON.stringify({ ...project, catalogueRevision: 1 }));
    localStorage.setItem(PREFS, JSON.stringify(prefs));
  } catch { /* import and download are independent of storage */ }
}

function queueSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveLocally, 150);
}

function renderDecorations() {
  document.body.toggleAttribute('data-decorations', prefs.decorations);
  $('decorations').setAttribute('aria-pressed', String(prefs.decorations));
  garland.hidden = !prefs.decorations;
}

function remember() {
  undo.push(project);
  if (undo.length > 35) undo.shift();
  redo.length = 0;
}

function currentPlan() {
  return project.builtScore ? verifyScore(project.scene, project.builtScore) : null;
}

function setSystem({ fit = false, position = 0, plan = undefined } = {}) {
  settingSystem = true;
  try {
    const verified = plan ?? currentPlan();
    transport.setSystem(project.scene, project.builtScore, verified, position);
    freeSpan = Math.max(30, Math.ceil((position + 8) / 30) * 30);
    stage.setScene(project.scene, project.builtScore, { fit, sharedStrings: verified?.sharedStrings });
    lastRenderNote = '';
    setText($('now-playing'), '');
    manualFlashes = [];
  } finally {
    settingSystem = false;
  }
  syncTransport();
}

function useProject(next, { fit = true, position = 0, plan, saveHistory = true } = {}) {
  if (saveHistory) remember();
  project = next;
  if (!project.score.parts.some(part => part.id === partId)) partId = project.score.parts[0].id;
  if (selected && !project.scene[selected.type === 'planet' ? 'planets' : 'strings'].some(x => x.id === selected.id)) selected = null;
  hover = null;
  setSystem({ fit, position, plan });
  renderPanels();
  queueSave();
}

function walkHistory(direction) {
  const from = direction < 0 ? undo : redo;
  const to = direction < 0 ? redo : undo;
  if (!from.length) return;
  const previous = from.pop();
  to.push(project);
  rollFresh = true;
  useProject(previous, { saveHistory: false });
  report(direction < 0 ? 'Edit undone.' : 'Edit restored.');
}

function activeCollection() {
  return PRESETS.find(preset => preset.id === project.builtScore?.preset)?.collection ?? 'standard';
}

function activeRepertoirePage() {
  const active = playlists[repertoireCollection].findIndex(preset => preset.id === project.builtScore?.preset);
  return Math.floor(Math.max(0, active) / itemsPerPage);
}

function browseCollection(collection) {
  if (repertoireCollection === collection) return;
  repertoireCollection = collection;
  repertoirePage = activeRepertoirePage();
  renderRepertoire();
}

function browseRepertoirePage(delta) {
  const lastPage = Math.ceil(playlists[repertoireCollection].length / itemsPerPage) - 1;
  repertoirePage = clamp(repertoirePage + delta, 0, lastPage);
  renderRepertoire();
}

function renderRepertoire() {
  const pieces = playlists[repertoireCollection];
  const first = repertoirePage * itemsPerPage;
  const end = Math.min(first + itemsPerPage, pieces.length);
  const key = repertoireCollection + '/' + repertoirePage;
  if (key !== renderedRepertoire) {
    buildRepertoire(pieces.slice(first, end));
    renderedRepertoire = key;
  }
  for (const collection of Object.keys(playlists)) {
    $('repertoire-' + collection).setAttribute('aria-pressed', String(collection === repertoireCollection));
  }
  $('repertoire-pagination').hidden = pieces.length <= itemsPerPage;
  $('repertoire-prev').disabled = first === 0;
  $('repertoire-next').disabled = end === pieces.length;
  const interval = first + 1 === end ? String(end) : (first + 1) + '–' + end;
  setText($('repertoire-range'), interval + ' of ' + pieces.length);

  for (const el of $('preset-list').children) {
    const active = project.builtScore?.preset === el.dataset.preset;
    const press = String(active);
    if (el.getAttribute('aria-pressed') !== press) el.setAttribute('aria-pressed', press);
    el.querySelector('.preset-mark').innerHTML = active ? icon('equaliser') : '';
  }
  const preset = PRESETS.find(p => p.id === project.builtScore?.preset);
  $('piece-description').textContent = preset?.description ?? (
    project.builtScore ? 'A custom score, verified against the orbital crossings.' : 'Listen for crossings or edit the system in Orbits.');
  $('piece-parts').textContent = project.builtScore?.parts.filter(p => !p.muted && p.notes.length).length ?? project.scene.voices?.length ?? 0;
  $('piece-orbits').textContent = stage.orbitCount;
  $('piece-planets').textContent = project.scene.planets.length;
  $('piece-strings').textContent = project.scene.strings.length;
  const reuse = $('piece-reuse');
  const plan = transport.plan;
  reuse.hidden = !plan;
  if (plan) {
    const shared = plan.sharedStrings.size;
    const sharing = shared ? ' · ' + shared + (shared === 1 ? ' string shared' : ' strings shared') + ' across orbits' : '';
    setText(reuse, plan.events.length + ' plucks per loop' + sharing);
  }
}

function buildRepertoire(presets) {
  const list = $('preset-list');
  list.replaceChildren();
  for (const preset of presets) {
    const item = button('', 'preset', () => choosePreset(preset), { 'data-preset': preset.id, 'aria-pressed': false });
    item.append(node('span', {}, [
      node('span', { class: 'preset-name', text: preset.title }),
      node('span', { class: 'preset-credit', text: preset.credit }),
    ]), node('span', { class: 'preset-mark', 'aria-hidden': true }));
    list.append(item);
  }
}

async function choosePreset(preset) {
  if (project.builtScore?.preset === preset.id && !dirtyScore()) return;
  const wasRunning = transport.running;
  const score = presetScore(preset);
  const plan = compileScore(score);
  partId = score.parts[0].id;
  rollFresh = true;
  useProject(projectForScore(score, plan), { plan });
  report(preset.title);
  if (wasRunning) await play();
}

function renderTitle() {
  $('scene-title').textContent = scoreTitle();
  $('stage-caption').textContent = project.builtScore ? 'Orbital score' : 'Orbit editor';
  const parts = project.scene.voices ?? [];
  $('stage-parts').replaceChildren(...parts.flatMap((part, index) => {
    if (part.muted || !project.scene.planets.some(p => p.voiceId === part.id) && !project.scene.strings.some(s => s.partId === part.id)) return [];
    const dot = node('i', { class: 'part-dot', 'aria-hidden': true });
    dot.style.setProperty('--part', PART_COLOURS[index]);
    return node('span', { title: part.name }, [dot, node('small', { text: part.name })]);
  }));
}

let lastComparedProject;
let isDirty;
function dirtyScore() {
  if (lastComparedProject !== project) {
    lastComparedProject = project;
    isDirty = JSON.stringify(project.score) !== JSON.stringify(project.builtScore);
  }
  return isDirty;
}

function renderPanels({ refreshRoll = true } = {}) {
  // A number or text field fires change on blur, before the destination
  // control receives its click. Keep those nodes alive until activation.
  if (deferPanel) {
    deferredRoll = Boolean(deferredRoll || refreshRoll);
    return;
  }
  $('undo').disabled = undo.length === 0;
  $('redo').disabled = redo.length === 0;
  const preset = PRESETS.find(p => p.id === project.builtScore?.preset);
  const source = $('seasonal-score-source');
  source.hidden = !preset?.source;
  if (preset?.source) {
    const link = source.querySelector('a');
    link.href = preset.source;
    setText(link, preset.title + (preset.licence ? ' · original recording' : ' · source score'));
  }
  const licence = $('seasonal-licence');
  if (licence) {
    licence.hidden = !preset?.licence;
    if (preset?.licence) {
      const link = licence.querySelector('a');
      link.href = preset.licence.url;
      setText(link, preset.licence.label);
    }
  }
  if (mode !== 'score') renderTitle();
  if (mode === 'listen') renderRepertoire();
  if (mode === 'orbits') renderOrbits($('orbit-editor'), project.scene, orbitSection, selected, orbitActions);
  if (mode === 'score') {
    renderScoreControls($('score-editor'), project.score, partId, dirtyScore(), scoreActions);
    if (refreshRoll) {
      roll.setScore(project.score, partId, rollFresh);
      rollFresh = false;
    }
    drawTimeline(performance.now(), true);
  }
  syncTransport();
}

function setMode(next, focusTab = false) {
  if (next === 'score' && expanded) expand(false);
  mode = next;
  instrument.dataset.mode = mode;
  stageWrap.hidden = mode === 'score';
  $('notation').hidden = mode !== 'score';
  $('fit-view').hidden = mode !== 'orbits';
  for (const tab of instrument.querySelectorAll('[role="tab"]')) {
    const isOn = tab.dataset.mode === mode;
    tab.tabIndex = isOn ? 0 : -1;
    tab.setAttribute('aria-selected', String(isOn));
    $(tab.getAttribute('aria-controls')).hidden = !isOn;
    if (focusTab && isOn) tab.focus({ preventScroll: true });
  }
  hover = null;
  report(mode === 'score' ? 'Edit note onsets in the piano roll.' :
    mode === 'orbits' ? 'Select a planet or string to edit it.' : 'Space plays or pauses.');
  renderPanels();
}

function setOrbitSection(next) {
  orbitSection = next;
  if (next === 'star') selected = null;
  else {
    const type = next === 'planets' ? 'planet' : 'string';
    const options = project.scene[next];
    const id = options.find(x => x.id === selectedIds[type])?.id ?? options[0]?.id;
    selected = id ? { type, id } : null;
  }
  renderPanels();
}

function identify(type, id, rerender = true) {
  selected = { type, id };
  selectedIds[type] = id;
  orbitSection = type === 'planet' ? 'planets' : 'strings';
  if (rerender) renderPanels();
}

function commitScene(scene, { fit = false, position = transport.renderTime, message = 'Orbit system updated.' } = {}) {
  useProject({ ...project, scene, builtScore: null }, { fit, position });
  report(message);
}

function modifyPlanet(id, changes) {
  const planets = project.scene.planets.map(item => item.id === id ? { ...item, ...changes } : item);
  commitScene({ ...project.scene, planets });
}

function alteredString(string, changes, star) {
  const value = { ...string, ...changes };
  if (segmentGeometry(value).length < .002) return null;
  return value.tuningLocked ? tunedString(value, star) : value;
}

function modifyString(id, changes) {
  const source = project.scene.strings.find(item => item.id === id);
  if (!source) return;
  const string = alteredString(source, changes, project.scene.star);
  if (!string) {
    report('Separate the anchors by at least 0.002 AU.', true);
    renderPanels();
    return;
  }
  const strings = project.scene.strings.map(item => item.id === id ? string : item);
  commitScene({ ...project.scene, strings });
}

function updateStar(changes) {
  const star = { ...project.scene.star, ...changes };
  const strings = project.scene.strings.map(string => string.tuningLocked ? tunedString(string, star) : string);
  commitScene({ ...project.scene, star, strings });
}

function addObject(type) {
  const field = type === 'planet' ? 'planets' : 'strings';
  const items = project.scene[field];
  const id = newId(type);
  let value;
  if (type === 'planet') {
    const a = clamp((project.scene.planets.at(-1)?.a ?? .8) + .21, .2, 5.8);
    value = { id, name: 'Planet ' + (items.length + 1), kind: 'circle', a, e: .35,
      rotation: 0, phase: (30 + items.length * 117) % 360, direction: 1, drift: -.018 };
  } else {
    const radius = project.scene.planets[0]?.a ?? 1.1;
    const theta = (items.length * 2.39996 + .52) % (2 * Math.PI);
    const anchor = (r, offset = 0) => ({ x: r * Math.cos(theta + offset), y: r * Math.sin(theta + offset) });
    value = makeAcousticString({ id, a: anchor(radius * .49, -.15), b: anchor(radius * 1.27, .13),
      sound: 'harp' }, project.scene.star, [60, 64, 67, 72, 76, 79][items.length % 6]);
  }
  identify(type, id, false);
  commitScene({ ...project.scene, [field]: [...items, value] }, { fit: true, message: type === 'planet' ? 'Planet added.' : 'String added.' });
  $(type === 'planet' ? 'planet-name' : 'string-note')?.focus({ preventScroll: true });
}

function removeObject(type, id) {
  const field = type === 'planet' ? 'planets' : 'strings';
  const items = project.scene[field].filter(item => item.id !== id);
  selected = items.length ? { type, id: items[0].id } : null;
  selectedIds[type] = selected?.id;
  commitScene({ ...project.scene, [field]: items }, { message: type === 'planet' ? 'Planet removed.' : 'String removed.' });
  $('pick-' + type)?.focus({ preventScroll: true });
}

const orbitActions = {
  select: identify, section: setOrbitSection, warn: message => report(message, true),
  planet: modifyPlanet, string: modifyString, star: updateStar, add: addObject,
  remove: removeObject, previewString,
  emptySystem: () => {
    selected = null;
    commitScene({ star: { mass: 1, yearSeconds: 8, metresPerUnit: .16 }, planets: [], strings: [], voices: [] },
      { position: 0, fit: true, message: 'Empty system ready to edit.' });
    setOrbitSection('planets');
  },
};

function commitScore(next, { rollRefresh = true } = {}) {
  remember();
  project = { ...project, score: { ...next, preset: null } };
  renderPanels({ refreshRoll: rollRefresh });
  queueSave();
}

function updatePart(id, changes) {
  commitScore({ ...project.score, parts: project.score.parts.map(part => part.id === id ? { ...part, ...changes } : part) });
}

function newScore() {
  const score = emptyScore();
  partId = score.parts[0].id;
  rollFresh = true;
  commitScore(score);
  report('New score ready to edit.');
  $('score-title')?.focus({ preventScroll: true });
}

function addPart() {
  const parts = project.score.parts;
  partId = newId('part');
  commitScore({ ...project.score, parts: [...parts, { id: partId, name: 'Part ' + (parts.length + 1),
    volume: .7, sound: 'harp', muted: false, notes: [] }] });
  $('part-name')?.focus({ preventScroll: true });
}

function pickPart(id) {
  partId = id;
  const pitches = project.score.parts.find(p => p.id === id)?.notes.map(n => n.midi) ?? [];
  if (pitches.length && pitches.every(midi => midi > roll.low + 23 || midi < roll.low)) {
    const mid = pitches.sort((a, b) => a - b)[Math.floor(pitches.length / 2)];
    roll.midi = mid;
    roll.low = mid >= 81 ? 72 : mid >= 64 ? 60 : mid >= 53 ? 48 : mid >= 37 ? 36 : 33;
  }
  renderPanels();
}

function buildScore() {
  if (!dirtyScore()) {
    setMode('orbits', true);
    return;
  }
  try {
    const plan = compileScore(project.score);
    useProject(projectForScore(project.score, plan), { plan });
    setMode('orbits', true);
    report(plan.events.length + ' plucks verified · ' + plan.scene.planets.length + ' planet' + (plan.scene.planets.length === 1 ? '' : 's') +
      ' · ' + plan.scene.strings.length + ' strings');
  } catch (error) {
    report(error.message, true);
  }
}

const scoreActions = {
  update: changes => commitScore({ ...project.score, ...changes }),
  configure: changes => {
    const result = changeGrid(project.score, changes);
    commitScore(result.score);
    if (result.removed) report(result.removed + ' pluck' + (result.removed === 1 ? '' : 's') + ' removed by the new grid. Undo restores the previous score.');
    else report('Score grid updated.');
  },
  part: updatePart, pickPart, add: addPart, build: buildScore,
  clear: id => updatePart(id, { notes: [] }),
  remove: id => {
    const parts = project.score.parts.filter(part => part.id !== id);
    partId = parts[0].id;
    commitScore({ ...project.score, parts });
    $('pick-part')?.focus({ preventScroll: true });
  },
};

function editNote(step, midi) {
  const part = project.score.parts.find(item => item.id === partId) ?? project.score.parts[0];
  const notes = part.notes.filter(note => note.step !== step || note.midi !== midi);
  const adding = notes.length === part.notes.length;
  if (adding && project.score.parts.reduce((total, item) => total + item.notes.length, 0) >= MAX_NOTES) {
    report('A score can contain up to ' + MAX_NOTES + ' plucks.', true);
    return;
  }
  if (adding) {
    notes.push({ step, midi });
    notes.sort((a, b) => a.step - b.step || a.midi - b.midi);
  }
  const next = { ...project.score, parts: project.score.parts.map(item => item.id !== part.id ? item : { ...item, notes }) };
  commitScore(next);
  if (adding) previewPitch(midi, part);
}

async function previewPitch(midi, part) {
  try {
    await audio.preview({ frequency: midiFrequency(midi), sound: part.sound, strength: part.volume });
  } catch (error) {
    report(error.message, true);
  }
}

async function previewString(id, u = .31) {
  const string = project.scene.strings.find(item => item.id === id);
  if (!string) return;
  const frequency = stringFrequency(string, project.scene.star);
  try {
    const context = await audio.open();
    if (!audio.note({ frequency, position: u, sound: string.sound, strength: .78 }, context.currentTime + .014)) {
      report('The frequency is outside this audio output’s range.', true);
      return;
    }
    manualFlashes = [{ event: { string, u, planet: {} }, at: performance.now() }];
    setText($('now-playing'), pitchInfo(string, project.scene.star).label);
    requestFrame();
  } catch (error) {
    report(error.message, true);
  }
}

async function play() {
  if (transport.running || transport.pending) { transport.pause(); return; }
  try {
    if (mode === 'score' && dirtyScore()) {
      const plan = compileScore(project.score);
      useProject(projectForScore(project.score, plan), { plan });
      report(plan.events.length + ' plucks verified. Playing the rebuilt score.');
    }
    if (transport.playbackRate < transport.rate) report('Dense system. Playback is slowed to keep the crossings distinct.');
    await transport.play();
  } catch (error) { report(error.message, true); }
}

function syncTransport() {
  if (settingSystem) return;
  const playing = transport.running || transport.pending;
  $('play-text').textContent = playing ? 'Pause' : 'Play';
  $('play').querySelector('[data-icon]').innerHTML = icon(playing ? 'pause' : 'play');
  $('loop').disabled = !transport.plan;
  $('loop').setAttribute('aria-pressed', transport.plan ? String(transport.loop) : 'false');
  $('speed').value = String(transport.rate);
  $('step').disabled = !transport.plan?.events.length && !transport.index?.stable.length && !transport.index?.drifting.length;
  const canPlay = mode === 'score' && dirtyScore()
    ? project.score.parts.some(part => !part.muted && part.notes.length)
    : project.scene.planets.length && project.scene.strings.length;
  $('play').disabled = !canPlay;
  if (!transport.running) clearTimeout(timer);
  drawTimeline(performance.now(), true);
  requestFrame();
}

function timeLabel(seconds) {
  const value = Math.floor(seconds + 1e-8);
  return Math.floor(value / 60) + ':' + String(value % 60).padStart(2, '0');
}

function drawTimeline(now, force = false) {
  if (!force && now - lastTransportDraw < 82) return;
  lastTransportDraw = now;
  const t = transport.visibleTime;
  const plan = transport.plan;
  if (!plan && t > freeSpan - 2) freeSpan = Math.ceil((t + 10) / 30) * 30;
  const span = plan ? plan.duration : freeSpan;
  seek.max = span;
  seek.value = t;
  sliderFill(seek);
  if (project.builtScore && plan) {
    const score = project.builtScore;
    const tick = Math.min(loopTicks(score) - 1, Math.floor(t / tickSeconds(score) + 1e-9));
    const bar = Math.floor(tick / stepsPerBar(score));
    const beat = Math.floor((tick % stepsPerBar(score)) / score.division);
    setText($('beat-display'), 'Bar ' + (bar + 1) + ' · Beat ' + (beat + 1));
    setText($('time-display'), timeLabel(t) + ' / ' + timeLabel(span));
    seek.setAttribute('aria-valuetext', 'Bar ' + (bar + 1) + ', beat ' + (beat + 1) + ', ' + timeLabel(t));
    if (mode === 'score' && roll.score) roll.markPlayhead(dirtyScore() ? null : tick);
  } else {
    setText($('beat-display'), transport.playbackRate < transport.rate
      ? 'Elapsed · ' + Number(transport.playbackRate.toPrecision(2)) + '×' : 'Elapsed');
    setText($('time-display'), timeLabel(t));
    seek.setAttribute('aria-valuetext', timeLabel(t));
    if (mode === 'score' && roll.score) roll.markPlayhead(null);
  }
}

function requestFrame() {
  if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
}

function draw(now) {
  frame = 0;
  const reduced = reduceMedia.matches;
  if (transport.running && reduced && now - pastFrame < 100) {
    timer = setTimeout(requestFrame, Math.max(12, 100 - (now - pastFrame)));
    return;
  }
  pastFrame = now;
  const time = transport.time;
  const recent = transport.running ? transport.recent.flatMap(event => {
    const age = (time - event.time) / transport.playbackRate;
    return age >= 0 && age < .49 ? { event, age } : [];
  }) : [];
  manualFlashes = manualFlashes.filter(hit => now - hit.at < 500);
  const hits = [...recent, ...manualFlashes.map(hit => ({ event: hit.event, age: (now - hit.at) / 1000 }))];
  if (mode !== 'score') stage.draw({ time: transport.renderTime, hits, reduced, hover, selected, editing: mode === 'orbits' });
  drawTimeline(now);
  const last = recent.at(-1)?.event.time;
  if (last !== undefined) {
    const names = [...new Set(recent.filter(hit => Math.abs(hit.event.time - last) < 1e-8)
      .map(hit => pitchInfo(hit.event.string, project.scene.star).label))].slice(0, 6).join(' · ');
    if (names !== lastRenderNote) {
      setText($('now-playing'), names);
      lastRenderNote = names;
    }
  }
  if (transport.running || manualFlashes.length) requestFrame();
}

function updateVolume() {
  audio.volume(prefs.volume / 100, prefs.muted);
  volume.value = prefs.volume;
  sliderFill(volume);
  $('mute').setAttribute('aria-pressed', String(prefs.muted));
  $('mute').querySelector('[data-icon]').innerHTML = icon(prefs.muted ? 'muted' : 'volume');
  queueSave();
}

function pointerDown(event) {
  if (event.button !== 0 || editingDrag) return;
  if (editedField()) document.activeElement.blur();
  const editing = mode === 'orbits';
  const pointer = stage.pointer(event);
  const hit = stage.hitTest(pointer, editing, selected, event.pointerType === 'touch');
  if (!hit) return;
  if (!editing || hit.type === 'string') {
    if (editing) identify('string', hit.id);
    if (!editing && event.pointerType === 'touch') touchTap = { id: event.pointerId, hit, pointer };
    else if (!editing) previewString(hit.id, hit.u);
    return;
  }
  event.preventDefault();
  transport.pause();
  editingDrag = { hit, pointer, pointerId: event.pointerId, base: project.scene, scene: project.scene, time: transport.renderTime };
  identify(hit.type === 'anchor' ? 'string' : 'planet', hit.id);
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add('dragging');
  canvas.style.cursor = 'grabbing';
}

function pointerMove(event) {
  const pointer = stage.pointer(event);
  if (editingDrag?.pointerId === event.pointerId) {
    const drag = editingDrag;
    if (!drag.changed && Math.hypot(pointer.x - drag.pointer.x, pointer.y - drag.pointer.y) < 2) return;
    const point = stage.world(pointer);
    const { hit, base } = drag;
    let scene;
    if (hit.type === 'planet') {
      const planets = base.planets.map(planet => planet.id === hit.id
        ? { ...planet, ...placePlanet(planet, base.star, point, drag.time) } : planet);
      scene = { ...base, planets };
    } else {
      point.x = clamp(point.x, -10, 10);
      point.y = clamp(point.y, -10, 10);
      const strings = base.strings.map(string => string.id === hit.id
        ? alteredString(string, { [hit.anchor]: point }, base.star) ?? string : string);
      scene = { ...base, strings };
    }
    drag.changed = true;
    drag.scene = scene;
    stage.setScene(scene, project.builtScore, { moving: true });
    requestFrame();
    return;
  }
  const hit = stage.hitTest(pointer, mode === 'orbits', selected);
  const redraw = hover?.id !== hit?.id || (hit?.type === 'string' && mode !== 'orbits');
  hover = hit;
  canvas.style.cursor = hit?.type === 'anchor' || hit?.type === 'planet' ? 'grab' : hit ? 'pointer' : '';
  if (redraw) requestFrame();
}

function pointerEnd(event) {
  if (touchTap?.id === event.pointerId) {
    const { hit, pointer } = touchTap;
    touchTap = null;
    const current = stage.pointer(event);
    if (event.type === 'pointerup' && Math.hypot(current.x - pointer.x, current.y - pointer.y) < 9) previewString(hit.id, hit.u);
  }
  if (editingDrag?.pointerId !== event.pointerId) return;
  const drag = editingDrag;
  editingDrag = null;
  canvas.classList.remove('dragging');
  canvas.style.cursor = '';
  if (event.type === 'pointerup' && drag.changed) commitScene(drag.scene, { position: drag.time });
  else stage.setScene(project.scene, project.builtScore);
}

function expand(value) {
  expanded = value;
  workbench.classList.toggle('expanded', value);
  document.body.classList.toggle('expanded-instrument', value);
  for (const el of [$('instrument').querySelector('.sidebar'), $('instrument').querySelector('.modebar'), $('model'),
    document.querySelector('.topbar'), document.querySelector('.masthead'), document.querySelector('.statusbar')]) {
    if (el) el.inert = value;
  }
  const full = $('full-view');
  full.querySelector('[data-icon]').innerHTML = icon(value ? 'collapse' : 'expand');
  setLabel(full, value ? 'Exit expanded view' : 'Expand instrument');
  full.focus({ preventScroll: true });
  if (value && workbench.requestFullscreen) {
    workbench.requestFullscreen().catch(() => { /* the full-viewport layout still applies */ });
  } else if (!value && document.fullscreenElement === workbench) {
    document.exitFullscreen().catch(() => {});
  }
}

function disposeObjectUrl(url) {
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

async function openProject(file) {
  if (!file) return;
  if (file.size > PROJECT_LIMIT) { report('This project is too large to open.', true); return; }
  try {
    const next = readProject(await file.text());
    partId = next.score.parts[0].id;
    rollFresh = true;
    useProject(next);
    if (next.builtScore?.preset) {
      repertoireCollection = activeCollection();
      repertoirePage = activeRepertoirePage();
    }
    setMode(next.builtScore ? 'listen' : 'orbits');
    report('Opened ' + file.name + '.');
  } catch (error) {
    report(error.message, true);
  }
}

function downloadProject() {
  const title = (project.builtScore?.title ?? project.score.title).normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const stem = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-+|-+$)/g, '') || 'gravitational-harp';
  const presetId = project.builtScore?.preset ?? project.score.preset;
  const preset = PRESETS.find(piece => piece.id === presetId);
  const download = preset?.licence ? { ...project, musicAttribution: {
    title: preset.title, credit: preset.credit, source: preset.source, licence: preset.licence.url, adaptation: 'Harp arrangement',
  } } : project;
  const file = new Blob([JSON.stringify(download, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const anchor = node('a', { href: url, download: stem + '.harp.json' });
  anchor.click();
  disposeObjectUrl(url);
  report('Project downloaded.');
}

function editedField() {
  return document.activeElement?.matches('#score-editor input[type="number"], #score-editor input[type="text"], ' +
    '#orbit-editor input[type="number"], #orbit-editor input[type="text"]');
}

function releasePanel() {
  clearTimeout(deferTimer);
  deferPanel = false;
  if (deferredRoll === null) return;
  const refreshRoll = deferredRoll;
  deferredRoll = null;
  renderPanels({ refreshRoll });
}

function bindControls() {
  document.addEventListener('pointerdown', event => {
    if (event.button === 0 && event.target !== document.activeElement && editedField()) deferPanel = true;
  }, true);
  document.addEventListener('pointerup', () => {
    if (deferPanel) deferTimer = setTimeout(releasePanel, 60);
  }, true);
  document.addEventListener('pointercancel', releasePanel);
  document.addEventListener('click', releasePanel);
  document.addEventListener('keydown', event => {
    if (event.key === 'Tab' && editedField() && !deferPanel) {
      deferPanel = true;
      deferTimer = setTimeout(releasePanel, 0);
    }
  }, true);
  for (const tab of instrument.querySelectorAll('[role="tab"]')) tab.addEventListener('click', () => setMode(tab.dataset.mode));
  instrument.querySelector('[role="tablist"]').addEventListener('keydown', event => {
    const modes = ['listen', 'orbits', 'score'];
    const index = modes.indexOf(mode);
    let next;
    if (event.key === 'ArrowLeft') next = (index + modes.length - 1) % modes.length;
    else if (event.key === 'ArrowRight') next = (index + 1) % modes.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = modes.length - 1;
    else return;
    event.preventDefault();
    setMode(modes[next], true);
  });
  for (const collection of Object.keys(playlists)) {
    $('repertoire-' + collection).addEventListener('click', () => browseCollection(collection));
  }
  $('repertoire-prev').addEventListener('click', () => browseRepertoirePage(-1));
  $('repertoire-next').addEventListener('click', () => browseRepertoirePage(1));
  $('edit-score').addEventListener('click', () => setMode('score', true));
  $('new-score').addEventListener('click', newScore);
  $('orbit-study').addEventListener('click', () => {
    orbitSection = 'planets';
    selected = null;
    commitScene(orbitStudy(), { fit: true, position: 0, message: 'Orbit study loaded · two ellipses and a driven spiral.' });
  });
  $('play').addEventListener('click', play);
  $('restart').addEventListener('click', () => {
    transport.seek(0);
    setText($('now-playing'), '');
  });
  $('step').addEventListener('click', async () => {
    try {
      const hits = await transport.step();
      if (hits.length) {
        manualFlashes = hits.map(event => ({ event, at: performance.now() }));
        setText($('now-playing'), [...new Set(hits.map(event => pitchInfo(event.string, project.scene.star).label))].slice(0, 6).join(' · '));
        requestFrame();
      } else report('No pluck ahead in the current range.');
    } catch (error) { report(error.message, true); }
  });
  seek.addEventListener('input', () => transport.seek(seek.valueAsNumber));
  $('speed').addEventListener('change', () => {
    prefs.rate = Number($('speed').value);
    transport.setRate(prefs.rate);
    queueSave();
  });
  $('loop').addEventListener('click', () => {
    prefs.loop = !transport.loop;
    transport.setLoop(prefs.loop);
    queueSave();
  });
  $('mute').addEventListener('click', () => {
    prefs.muted = !prefs.muted;
    updateVolume();
  });
  volume.addEventListener('input', () => { prefs.volume = volume.valueAsNumber; updateVolume(); });
  $('undo').addEventListener('click', () => walkHistory(-1));
  $('redo').addEventListener('click', () => walkHistory(1));
  $('decorations').addEventListener('click', () => {
    prefs.decorations = !prefs.decorations;
    renderDecorations();
    queueSave();
  });
  $('fit-view').addEventListener('click', () => stage.fit(transport.renderTime));
  $('full-view').addEventListener('click', () => expand(!expanded));
  $('open-project').addEventListener('click', () => $('project-file').click());
  $('project-file').addEventListener('change', event => {
    openProject(event.target.files[0]);
    event.target.value = '';
  });
  $('save-project').addEventListener('click', downloadProject);
  document.querySelector('.model-link').addEventListener('click', () => { $('model').open = true; });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && expanded) expand(false);
  });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && expanded) { expand(false); return; }
    const onInput = event.target.closest?.('input,select,textarea,[contenteditable]');
    if ((event.ctrlKey || event.metaKey) && !onInput && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      walkHistory(event.shiftKey ? 1 : -1);
    }
    if (event.code === 'Space' && !event.repeat && !event.target.closest?.('button,input,select,textarea,a,summary,[contenteditable]') && !$('play').disabled) {
      event.preventDefault();
      play();
    }
  });
  window.addEventListener('pagehide', saveLocally);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { requestFrame(); return; }
    const wasPlaying = transport.running || transport.pending;
    if (wasPlaying) { transport.pause(); report('Paused when this tab was hidden.'); }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  });
  reduceMedia.addEventListener('change', requestFrame);
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove, { passive: true });
  canvas.addEventListener('touchmove', event => {
    if (editingDrag && event.cancelable) event.preventDefault();
  }, { passive: false });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, pointerEnd);
  canvas.addEventListener('pointerleave', () => { if (!editingDrag) { hover = null; requestFrame(); } });
}

fillIcons();
bindControls();
renderDecorations();
observeGarland(garland);
updateVolume();
stage.resize();
setSystem({ fit: true });
renderPanels();
report(initial.recovered ? 'The last local project could not be restored. A preset is ready to play.' : 'Space plays or pauses.');
if (initial.upgradedPreset) queueSave();
window.addEventListener('load', () => {
  if (navigator.connection?.saveData) return;
  if (window.requestIdleCallback) requestIdleCallback(() => audio.preload());
  else audio.preload();
}, { once: true });
