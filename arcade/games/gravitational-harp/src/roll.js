import { clamp } from './orbits.js';
import { MIDI_MAX, PART_COLOURS, isBlack, noteLabel, stepsPerBar } from './music.js';
import { node, button } from './ui.js';

export class PianoRoll {
  constructor({ edit, preview }) {
    this.grid = document.getElementById('roll-grid');
    this.scroll = document.getElementById('roll-scroll');
    this.title = document.getElementById('roll-title');
    this.barChoice = document.getElementById('bar-choice');
    this.range = document.getElementById('pitch-range');
    this.prev = document.getElementById('bar-prev');
    this.next = document.getElementById('bar-next');
    this.count = document.getElementById('roll-count');
    this.edit = edit;
    this.preview = preview;
    this.bar = 0;
    this.low = 60;
    this.midi = 72;
    this.offset = 0;
    this.playing = [];
    this.prev.addEventListener('click', () => this.showBar(this.bar - 1));
    this.next.addEventListener('click', () => this.showBar(this.bar + 1));
    this.barChoice.addEventListener('change', () => this.showBar(Number(this.barChoice.value)));
    this.range.addEventListener('change', () => {
      this.low = Number(this.range.value);
      this.render();
      this.scrollToPitch();
    });
    this.grid.addEventListener('keydown', event => this.keydown(event));
    this.grid.addEventListener('click', event => {
      const target = event.target.closest('.roll-cell');
      if (target) this.activate(target);
    });
  }

  setScore(score, partId, fresh = false) {
    if (fresh) {
      this.bar = 0;
      this.offset = 0;
      const selected = score.parts.find(part => part.id === partId) ?? score.parts[0];
      const pitches = selected.notes.map(note => note.midi).sort((a, b) => a - b);
      this.midi = pitches[Math.floor(pitches.length / 2)] ?? 72;
      this.low = this.midi >= 81 ? 72 : this.midi >= 64 ? 60 : this.midi >= 53 ? 48 : this.midi >= 37 ? 36 : 33;
    }
    this.score = score;
    this.partId = partId;
    this.render();
    if (fresh) this.scrollToPitch();
  }

  showBar(bar, focus = false) {
    this.bar = clamp(bar, 0, this.score.bars - 1);
    this.render();
    if (focus) this.currentCell()?.focus();
    else this.scrollToPitch();
  }

  scrollToPitch() {
    const steps = stepsPerBar(this.score);
    const part = this.score.parts.find(item => item.id === this.partId) ?? this.score.parts[0];
    const pitches = part.notes.filter(note => Math.floor(note.step / steps) === this.bar &&
      note.midi >= this.low && note.midi < this.low + 24).map(note => note.midi);
    const focus = pitches.length ? Math.max(...pitches) + 1 : this.midi + 3;
    const row = this.grid.querySelector('[data-midi-row="' + clamp(focus, this.low, Math.min(MIDI_MAX, this.low + 23)) + '"]');
    if (row) this.scroll.scrollTop = Math.max(0, row.offsetTop - 30);
  }

  currentCell() {
    return this.cells.get(this.midi * 64 + this.offset);
  }

  render() {
    const { score } = this;
    const restore = this.grid.contains(document.activeElement);
    const steps = stepsPerBar(score);
    const high = Math.min(MIDI_MAX, this.low + 23);
    this.bar = clamp(this.bar, 0, score.bars - 1);
    this.offset = clamp(this.offset, 0, steps - 1);
    this.midi = clamp(this.midi, this.low, high);
    this.title.textContent = score.title;
    this.barChoice.replaceChildren(...Array.from({ length: score.bars }, (_, index) =>
      node('option', { value: index, text: 'Bar ' + (index + 1) })));
    this.barChoice.value = this.bar;
    this.range.value = this.low;
    this.prev.disabled = this.bar === 0;
    this.next.disabled = this.bar === score.bars - 1;
    this.grid.style.setProperty('--steps', steps);
    this.grid.setAttribute('aria-rowcount', high - this.low + 2);
    this.grid.setAttribute('aria-colcount', steps + 1);
    this.cells = new Map();
    this.columns = Array.from({ length: steps }, () => []);
    this.playing = [];
    const partIndex = Math.max(0, score.parts.findIndex(part => part.id === this.partId));
    const part = score.parts[partIndex];
    const notePositions = new Map();
    let count = 0;
    for (const [index, voice] of score.parts.entries()) {
      for (const { step, midi } of voice.notes) {
        const relative = step - this.bar * steps;
        if (relative < 0 || relative >= steps) continue;
        const key = midi * 64 + relative;
        if (!notePositions.has(key) || index === partIndex) notePositions.set(key, index);
        if (index === partIndex) count++;
      }
    }
    this.count.value = count + (count === 1 ? ' pluck' : ' plucks');
    const ruler = node('div', { class: 'note-row roll-ruler', role: 'row' }, [
      node('div', { class: 'roll-key', role: 'columnheader', text: 'Pitch' }),
    ]);
    for (let i = 0; i < steps; i++) {
      const beat = i % score.division === 0;
      const tick = node('div', { class: 'roll-tick' + (beat ? ' beat' : ''), role: 'columnheader',
        'aria-label': this.stepLabel(i), text: beat ? String(i / score.division + 1) : '·' });
      this.columns[i].push(tick);
      ruler.append(tick);
    }
    const fragment = document.createDocumentFragment();
    fragment.append(ruler);
    for (let midi = high; midi >= this.low; midi--) {
      const colourKey = (isBlack(midi) ? ' is-black' : '') + (midi % 12 === 0 ? ' octave' : '');
      const label = noteLabel(midi);
      const key = button(label, 'key-preview', () => this.preview(midi, part), { title: 'Preview ' + label, tabIndex: -1 });
      const row = node('div', { class: 'note-row', role: 'row', 'data-midi-row': midi }, [
        node('div', { class: 'roll-key' + colourKey, role: 'rowheader' }, [key]),
      ]);
      for (let i = 0; i < steps; i++) {
        const index = notePositions.get(midi * 64 + i);
        const active = index === partIndex;
        const ghost = index !== undefined && !active;
        const text = label + ', bar ' + (this.bar + 1) + ', ' + this.stepLabel(i) + (ghost ? ', other part' : '');
        const className = 'roll-cell' + colourKey + (i % score.division === 0 ? ' beat' : '') + (active ? ' on' : ghost ? ' ghost' : '');
        const cell = node('button', { class: className, type: 'button', 'aria-pressed': active, 'aria-label': text,
          title: text, 'data-midi': midi, 'data-offset': i, tabIndex: this.midi === midi && this.offset === i ? 0 : -1 });
        if (index !== undefined) cell.style.setProperty('--cell-colour', PART_COLOURS[index]);
        this.cells.set(midi * 64 + i, cell);
        this.columns[i].push(cell);
        row.append(node('div', { role: 'gridcell', class: 'cell-wrap' }, [cell]));
      }
      fragment.append(row);
    }
    this.grid.replaceChildren(fragment);
    if (restore) this.currentCell()?.focus({ preventScroll: true });
  }

  stepLabel(step) {
    const division = this.score.division;
    const beat = Math.floor(step / division) + 1;
    const subdivision = step % division;
    return 'beat ' + beat + (subdivision ? ', division ' + (subdivision + 1) : '');
  }

  activate(target) {
    const old = this.currentCell();
    if (old) old.tabIndex = -1;
    this.midi = Number(target.dataset.midi);
    this.offset = Number(target.dataset.offset);
    target.tabIndex = 0;
    this.edit(this.bar * stepsPerBar(this.score) + this.offset, this.midi);
  }

  keydown(event) {
    const cell = event.target.closest('.roll-cell');
    if (!cell) return;
    let midi = Number(cell.dataset.midi);
    let offset = Number(cell.dataset.offset);
    const last = stepsPerBar(this.score) - 1;
    switch (event.key) {
      case 'ArrowUp': midi++; break;
      case 'ArrowDown': midi--; break;
      case 'ArrowLeft': offset--; break;
      case 'ArrowRight': offset++; break;
      case 'Home': offset = 0; break;
      case 'End': offset = last; break;
      case 'PageUp': event.preventDefault(); this.showBar(this.bar - 1, true); return;
      case 'PageDown': event.preventDefault(); this.showBar(this.bar + 1, true); return;
      default: return;
    }
    event.preventDefault();
    cell.tabIndex = -1;
    this.midi = clamp(midi, this.low, Math.min(MIDI_MAX, this.low + 23));
    this.offset = clamp(offset, 0, last);
    const next = this.currentCell();
    next.tabIndex = 0;
    next.focus();
  }

  markPlayhead(step) {
    const size = stepsPerBar(this.score);
    const position = step == null || Math.floor(step / size) !== this.bar ? -1 : step % size;
    if (position === this.playStep && this.playing.length) return;
    for (const item of this.playing) item.classList.remove('playing');
    this.playing = this.columns[position] ?? [];
    for (const item of this.playing) item.classList.add('playing');
    this.playStep = position;
  }
}
