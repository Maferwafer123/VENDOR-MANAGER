export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const PATHS = {
  home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
  ask: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  vendors: '<path d="M5 20V5h9v15"/><path d="M14 10h5v10"/><path d="M3 20h18M8 9h3M8 13h3"/>',
  tickets: '<path d="M4 7h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4z"/><path d="M14 7v10" stroke-dasharray="2 2.5"/>',
  chevron: '<path d="M7 10l5 5 5-5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  half: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 010 16z" fill="currentColor"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  alert: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  send: '<path d="M4 12l16-7-6 16-3-7z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  back: '<path d="M14 6l-6 6 6 6"/>',
};
export const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

const VENDOR_COLORS = { acm: '#0a66c2', bet: '#0e7c86', gam: '#5a49b8' };
export const mark = (vendor, size = '') =>
  `<span class="mark ${size}" style="--c:${VENDOR_COLORS[vendor.id] || '#0b2545'}" aria-hidden="true">${esc(vendor.name.split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span>`;
export const person = (name) =>
  `<span class="person" aria-hidden="true">${esc(name.replace(/\(.*\)/, '').trim().split(' ').map((w) => w[0]).slice(0, 2).join(''))}</span>`;

export const urgency = (level) => `<span class="urgency ${level}">${level}</span>`;
export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const shortDate = (iso) =>
  !iso ? '—' : new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Dropdown and segmented control keep their value in a hidden input, so forms read `.value` as usual.
export function dropdown(id, label, options, selected = '', placeholder = 'Choose') {
  const current = options.find(([value]) => value === selected);
  return `<div class="dd" data-control>
    <input type="hidden" id="${id}" value="${esc(selected)}">
    <button type="button" class="dd-button" aria-haspopup="listbox" aria-expanded="false">
      <span class="dd-label">${esc(label)}</span><span class="dd-value">${current ? esc(current[1]) : esc(placeholder)}</span>${icon('chevron')}</button>
    <ul class="dd-menu" role="listbox" aria-label="${esc(label)}">${options.map(([value, text]) =>
      `<li><button type="button" role="option" data-value="${esc(value)}" aria-selected="${value === selected}"><span>${esc(text)}</span>${icon('check')}</button></li>`).join('')}</ul></div>`;
}

export function segmented(id, label, options, selected) {
  const index = Math.max(0, options.findIndex(([value]) => value === selected));
  return `<div class="seg" data-control role="radiogroup" aria-label="${esc(label)}" style="--n:${options.length};--i:${index}">
    <input type="hidden" id="${id}" value="${esc(selected)}">${options.map(([value, text]) =>
      `<button type="button" role="radio" data-value="${esc(value)}" aria-checked="${value === selected}">${esc(text)}</button>`).join('')}</div>`;
}

export function wireControls(root, onChange = () => {}) {
  root.querySelectorAll('[data-control]').forEach((control) => {
    const input = control.querySelector('input');
    const toggle = control.querySelector('.dd-button');
    const choices = [...control.querySelectorAll('[data-value]')];
    const setOpen = (open) => {
      if (!toggle) return;
      control.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open);
    };
    choices.forEach((choice, i) => {
      choice.onclick = () => {
        input.value = choice.dataset.value;
        const attr = toggle ? 'aria-selected' : 'aria-checked';
        choices.forEach((c) => c.setAttribute(attr, c === choice));
        if (toggle) {
          control.querySelector('.dd-value').textContent = choice.textContent;
          setOpen(false);
          toggle.focus();
        } else control.style.setProperty('--i', i);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        onChange(input.id, input.value);
      };
    });
    if (!toggle) return;
    toggle.onclick = () => {
      const open = !control.classList.contains('open');
      setOpen(open);
      if (open) (choices.find((c) => c.getAttribute('aria-selected') === 'true') || choices[0]).focus({ preventScroll: true });
    };
    control.onkeydown = (e) => {
      if (e.key === 'Escape') { setOpen(false); toggle.focus(); }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      setOpen(true);
      const i = choices.indexOf(document.activeElement);
      choices[(i + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length].focus();
    };
    control.addEventListener('focusout', (e) => { if (!control.contains(e.relatedTarget)) setOpen(false); });
  });
}
