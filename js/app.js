import { icon } from './ui.js';
import * as home from './views/home.js';
import * as ask from './views/ask.js';
import * as vendorsView from './views/vendors.js';
import * as ticketsView from './views/tickets.js';
import * as meeting from './views/meeting.js';

const views = { home, ask, vendors: vendorsView, tickets: ticketsView, meeting };
const nav = document.querySelector('nav');
nav.innerHTML = [['home', 'Home'], ['ask', 'Ask'], ['vendors', 'Vendors'], ['tickets', 'Tickets']]
  .map(([view, label]) => `<button data-view="${view}">${icon(view)}<span>${label}</span></button>`).join('');

export function go(view, params = {}) {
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

document.querySelectorAll('.side [data-view]').forEach((b) => { b.onclick = () => go(b.dataset.view); });
go('home');
