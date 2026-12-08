import { icon } from './ui.js';
import { load, isManager, setRole, setName, actor, REQUESTERS, reset } from './store.js';
import * as home from './views/home.js';
import * as ask from './views/ask.js';
import * as vendorsView from './views/vendors.js';
import * as ticketsView from './views/tickets.js';
import * as meeting from './views/meeting.js';

const views = { home, ask, vendors: vendorsView, tickets: ticketsView, meeting };
const nav = document.querySelector('nav');
nav.innerHTML = [['home', 'Home'], ['ask', 'Ask'], ['vendors', 'Vendors'], ['tickets', 'Tickets']]
  .map(([view, label]) => `<button data-view="${view}">${icon(view)}<span>${label}</span></button>`).join('');

let current = { view: 'home', params: {} };

// Redraws the screen after something changed in the ticket panel.
export function refresh() {
  const { view, params } = current;
  go(view, { ...params, code: undefined, report: undefined, tab: view === 'vendors' && params.vendorId ? 'Tickets' : undefined });
}

export function go(view, params = {}) {
  current = { view, params };
  const container = document.getElementById('app');
  const changed = document.body.dataset.view !== view;
  document.getElementById('drawer').close();
  container.innerHTML = '';
  // Entrance motion only when the screen changes, not on every filter change.
  container.classList.toggle('enter', changed);
  document.body.dataset.view = view;
  nav.querySelectorAll('button').forEach((b) => {
    if (b.dataset.view === view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  views[view].render(container, params);
  if (changed || params.vendorId || params.add) window.scrollTo(0, 0);
}

// Demo login: it only switches the view. It protects nothing, so it asks for no password.
function drawWho() {
  const who = document.querySelector('.who');
  who.innerHTML = `<span class="who-role">View as <b>${isManager() ? 'Vendor manager' : 'Requester'}</b></span>
    ${isManager() ? '' : `<select id="me" aria-label="Which person you are">${REQUESTERS.map((n) => `<option ${n === actor().name ? 'selected' : ''}>${n}</option>`).join('')}</select>`}
    <button id="switch-role">${isManager() ? 'Log out' : 'Log in as manager'}</button>
    <button id="reset">Reset demo</button>`;
  const change = (role) => { setRole(role); drawWho(); go(document.body.dataset.view === 'meeting' ? 'ask' : document.body.dataset.view); };
  who.querySelector('#switch-role').onclick = () => {
    if (isManager()) { change('requester'); return; }
    const dialog = document.getElementById('login');
    dialog.innerHTML = `<img src="assets/logo.svg" alt="" width="52" height="52"><h2 id="login-title">Vendor manager login</h2>
      <p class="muted">Demo only: no password. The real product will ask for your company account.</p>
      <div class="row"><button class="primary" id="enter">Enter as vendor manager</button><button class="secondary" id="cancel">Cancel</button></div>`;
    dialog.querySelector('#enter').onclick = () => { dialog.close(); change('manager'); };
    dialog.querySelector('#cancel').onclick = () => dialog.close();
    dialog.showModal();
  };
  who.querySelector('#me')?.addEventListener('change', (e) => { setName(e.target.value); refresh(); });
  who.querySelector('#reset').onclick = () => {
    if (window.confirm('Delete your demo changes and bring back the sample data?')) reset();
  };
}

document.querySelectorAll('.side [data-view]').forEach((b) => { b.onclick = () => go(b.dataset.view); });
load();
drawWho();
go('home');
