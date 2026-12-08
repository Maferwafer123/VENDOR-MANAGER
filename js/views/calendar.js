import { go } from '../app.js';
import { esc, icon, mark, plural, shortDate } from '../ui.js';
import { vendors, meetings, notify, today } from '../data.js';
import { actor, save } from '../store.js';
import { monthGrid, calendarEvents, addMonths, addDays, addNotify, pickSlot, EVENT_TYPES } from '../plan.js';

let month = today.slice(0, 7);
let type = '';

const vendorOf = (id) => vendors.find((v) => v.id === id);
const events = () => calendarEvents(vendors, meetings).filter((e) => !type || e.type === type);
const row = (e) => `<button data-event="${esc(e.id)}">${mark(vendorOf(e.vendorId), 'small')}
  <span class="grow"><b>${e.title}</b><span class="muted">${esc(vendorOf(e.vendorId).name)}, ${shortDate(e.date)}</span></span></button>`;

export function calendarSection() {
  const all = events();
  const soon = all.filter((e) => e.date >= today && e.date <= addDays(today, 60));
  const waiting = meetings.filter((m) => !m.date && !vendorOf(m.vendorId)?.archived);
  const label = new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return `<div class="filters" role="group" aria-label="Event type">${[['', 'All'], ...EVENT_TYPES.map((x) => [x, x])]
      .map(([v, text]) => `<button type="button" data-type="${v}" aria-pressed="${v === type}">${text}</button>`).join('')}</div>
    <div class="two"><section class="panel">
      <div class="cal-head"><button class="icon-button" data-month="-1" aria-label="Previous month">${icon('back')}</button><h2>${label}</h2>
        <button class="icon-button next" data-month="1" aria-label="Next month">${icon('back')}</button></div>
      <div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<span class="cal-name">${d}</span>`).join('')}
        ${monthGrid(month).map((date) => {
          if (!date) return '<span></span>';
          const here = all.filter((e) => e.date === date);
          return `<button class="cal-day ${date === today ? 'today' : ''}" data-day="${date}" aria-label="${shortDate(date)}, ${plural(here.length, 'event')}">
            <span>${Number(date.slice(8))}</span><span class="dots">${here.slice(0, 4).map((e) => `<i class="${e.type}"></i>`).join('')}</span></button>`;
        }).join('')}</div>
      <p class="legend">${EVENT_TYPES.map((x) => `<i class="key ${x}"></i>${x}`).join('')}</p></section>
    <section class="panel"><h2>Coming up in 60 days</h2><div class="timeline">${soon.map(row).join('') || '<p class="muted">Nothing coming up.</p>'}</div>
      ${waiting.length ? `<h3>Waiting for the vendor to pick a time</h3><div class="timeline">${waiting.map((m) => `<button data-request="${m.id}">${mark(vendorOf(m.vendorId), 'small')}
        <span class="grow"><b>${esc(vendorOf(m.vendorId).name)}</b><span class="muted">Requested by ${esc(m.requester)}</span></span></button>`).join('')}</div>` : ''}</section></div>`;
}

function show(html, redraw) {
  const panel = document.getElementById('drawer');
  panel.setAttribute('aria-label', 'Calendar detail');
  panel.innerHTML = `<div class="drawer-body">${html}</div>`;
  panel.onclick = (e) => { if (e.target === panel) panel.close(); };
  panel.onclose = redraw;
  if (!panel.open) panel.showModal();
  panel.querySelector('#close').onclick = () => panel.close();
  return panel;
}

const head = (title, sub) => `<div class="drawer-head"><div class="grow"><p class="muted">${sub}</p><h2>${title}</h2></div>
  <button class="icon-button" id="close" aria-label="Close">${icon('close')}</button></div>`;

function meetingDetail(m) {
  return `<h3>Topics</h3><ul>${m.topics.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <p class="muted">With: ${esc(m.invitees.join(', ') || 'no vendor contacts selected')}. Set up by ${esc(m.requester)}.</p>`;
}

function openEvent(e, redraw) {
  const people = notify[e.id] || [];
  const panel = show(`${head(`${e.title}: ${esc(vendorOf(e.vendorId).name)}`, `${shortDate(e.date)}${e.meeting ? `, ${esc(e.meeting.time)}` : ''}`)}
    ${e.meeting ? meetingDetail(e.meeting) : ''}
    <section class="step"><h3>Notify someone</h3><p class="muted">${people.length ? `Also included: ${esc(people.join(', '))}` : 'Only the vendor manager gets this reminder.'}</p>
      <input id="who" aria-label="Name or email" placeholder="Name or email"><p id="who-error" class="red" aria-live="polite"></p>
      <div class="row"><button class="primary" id="add-who">Add to this reminder</button></div></section>
    <p><button class="secondary" id="go-vendor">Open vendor</button></p><p class="muted">Demo only: no reminder is sent.</p>`, redraw);
  panel.querySelector('#add-who').onclick = () => {
    const error = addNotify(notify, e.id, panel.querySelector('#who').value);
    if (error) { panel.querySelector('#who-error').textContent = error; return; }
    save();
    openEvent(e, redraw);
  };
  panel.querySelector('#go-vendor').onclick = () => { panel.onclose = null; go('vendors', { vendorId: e.vendorId }); };
}

function openRequest(m, redraw) {
  const panel = show(`${head(`Meeting request: ${esc(vendorOf(m.vendorId).name)}`, `Urgency ${m.urgency}, ${esc(m.timezone)}`)}${meetingDetail(m)}
    <section class="step demo-step"><h3>Demo: play the vendor</h3><div class="row">${m.slots.map((s, i) => `<button class="secondary" data-slot="${i}">${shortDate(s.date)}, ${esc(s.time)}</button>`).join('')}</div></section>`, redraw);
  panel.querySelectorAll('[data-slot]').forEach((b) => {
    b.onclick = () => { pickSlot(m, Number(b.dataset.slot)); save(); month = m.date.slice(0, 7); panel.close(); };
  });
}

function openDay(date, redraw) {
  const here = events().filter((e) => e.date === date);
  const panel = show(`${head(shortDate(date), 'Day')}<div class="timeline">${here.map(row).join('') || '<p class="muted">Nothing on this day.</p>'}</div>
    ${date > today || (actor().manager && date === today) ? `<p><button class="primary" id="meet">${actor().manager ? 'Schedule a meeting' : 'Request a meeting'} on this day</button></p>` : ''}`, redraw);
  panel.querySelectorAll('[data-event]').forEach((b) => { b.onclick = () => openEvent(here.find((e) => e.id === b.dataset.event), redraw); });
  panel.querySelector('#meet')?.addEventListener('click', () => { panel.onclose = null; go('meeting', { date }); });
}

export function wireCalendar(root, redraw) {
  root.querySelectorAll('[data-type]').forEach((b) => { b.onclick = () => { type = b.dataset.type; redraw(); }; });
  root.querySelectorAll('[data-month]').forEach((b) => { b.onclick = () => { month = addMonths(`${month}-01`, Number(b.dataset.month)).slice(0, 7); redraw(); }; });
  root.querySelectorAll('[data-day]').forEach((b) => { b.onclick = () => openDay(b.dataset.day, redraw); });
  root.querySelectorAll('[data-event]').forEach((b) => { b.onclick = () => openEvent(events().find((e) => e.id === b.dataset.event), redraw); });
  root.querySelectorAll('[data-request]').forEach((b) => { b.onclick = () => openRequest(meetings.find((m) => m.id === b.dataset.request), redraw); });
}
