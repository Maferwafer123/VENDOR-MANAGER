import * as ask from './views/ask.js';
import * as vendorsView from './views/vendors.js';
import * as cases from './views/cases.js';
import * as meeting from './views/meeting.js';

export function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const views = { ask, vendors: vendorsView, cases, meeting };

export function go(view, params = {}) {
  const container = document.getElementById('app');
  container.innerHTML = '';
  // Entrance motion only when the screen changes, not on every filter change.
  container.classList.toggle('enter', document.body.dataset.view !== view);
  document.body.dataset.view = view;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  views[view].render(container, params);
  window.scrollTo(0, 0);
}

document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => go(b.dataset.view); });
go('ask');
