const icons = {
  play: '<path d="M7 4.7v14.6l12-7.3z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3.1"/>',
  download: '<path d="M12 3v11m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  undo: '<path d="M8 6l-4 4 4 4m-4-4h10a5 5 0 010 10h-2"/>',
  redo: '<path d="M16 6l4 4-4 4m4-4H10a5 5 0 000 10h2"/>',
  snowflake: '<path d="M12 3v18M4.2 7.5l15.6 9m0-9-15.6 9M9.5 4.5 12 7l2.5-2.5m-5 15L12 17l2.5 2.5m-9-9.9 3.4-.9-.9-3.4m8 13.4-.9-3.4 3.4-.9m0-4.8-3.4-.9.9-3.4m-8 13.4.9-3.4-3.4-.9"/>',
  restart: '<path d="M6 5v14m12-13-8 6 8 6z"/>',
  step: '<path d="M18 5v14M6 6l8 6-8 6z"/>',
  loop: '<path d="M6 8h13l-3-3m3 3-3 3M18 16H5l3-3m-3 3 3 3"/>',
  volume: '<path d="M4 10v4h4l4 4V6l-4 4H4zm11-2a5 5 0 010 8m2-10a8 8 0 010 12"/>',
  muted: '<path d="M4 10v4h4l4 4V6l-4 4H4zm12-1 5 6m0-6-5 6"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  collapse: '<path d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>',
  fit: '<circle cx="12" cy="12" r="6"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  right: '<path d="m10 6 6 6-6 6"/>',
  equaliser: '<path d="M5 10v4m4-7v10m4-13v16m4-11v6"/>',
};

export function icon(name) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';
}

export function node(tag, props = {}, children = []) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'text') el.textContent = value;
    else if (key === 'class') el.className = value;
    else if (key.startsWith('aria-') || key.startsWith('data-') || key === 'role') el.setAttribute(key, value);
    else el[key] = value;
  }
  el.append(...children);
  return el;
}

export function button(text, className, onClick, props = {}) {
  const el = node('button', { type: 'button', class: className, text, ...props });
  el.addEventListener('click', onClick);
  return el;
}

export function select(name, items, value, onChange) {
  const field = node('select', { id: name });
  for (const entry of items) {
    const { key, text } = typeof entry === 'object' ? entry : { key: entry, text: entry };
    field.append(node('option', { value: key, text }));
  }
  field.value = value;
  field.addEventListener('change', () => onChange(field.value));
  return field;
}

export function field(label, control, wide = false) {
  return node('label', { class: 'field' + (wide ? ' wide' : '') }, [node('span', { text: label }), control]);
}

export function textInput(name, value, onChange, { maxLength = 64, ...attrs } = {}) {
  const input = node('input', { id: name, type: 'text', value, maxLength, ...attrs });
  input.addEventListener('change', () => {
    const text = input.value.trim();
    if (!text) { input.value = value; return; }
    if (text !== value) onChange(text, input);
  });
  return input;
}

export function numberInput(name, value, onChange, { min, max, step = 'any', places = 5, ...attrs } = {}) {
  const magnitude = Math.abs(value);
  const display = magnitude !== 0 && (magnitude < 10 ** -places || magnitude >= 1e7)
    ? String(Number(value.toPrecision(6))) : String(Number(value.toFixed(places)));
  const input = node('input', { id: name, type: 'number', value: display, min, max, step, ...attrs });
  input.addEventListener('change', () => {
    if (input.value === '' || !input.validity.valid) {
      input.value = display;
      return;
    }
    if (input.value !== display) onChange(input.valueAsNumber, input);
  });
  return input;
}

export function toggle(name, label, checked, onChange) {
  const input = node('input', { id: name, type: 'checkbox', checked });
  input.addEventListener('change', () => onChange(input.checked));
  return node('label', { class: 'toggle-row' }, [input, document.createTextNode(label)]);
}

export const grid = (...contents) => node('div', { class: 'field-grid' }, contents);
export const paragraph = (text, className) => node('p', { text, class: className });

export function replaceKeepingFocus(target, children) {
  const active = document.activeElement;
  const focusedId = target.contains(active) ? active.id : null;
  const open = Array.from(target.querySelectorAll('details[open][id]')).map(item => item.id);
  target.replaceChildren(...children);
  for (const id of open) {
    const details = document.getElementById(id);
    if (details) details.open = true;
  }
  if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
}

export function sliderFill(input) {
  const min = Number(input.min || 0);
  const max = Number(input.max || 100);
  input.style.setProperty('--range-value', ((Number(input.value) - min) / (max - min || 1)) * 100 + '%');
}
