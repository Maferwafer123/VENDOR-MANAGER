import { go } from '../app.js';
import { esc, icon, dropdown, segmented, wireControls, shortDate } from '../ui.js';
import { today, tickets, meetings } from '../data.js';
import { activeVendors, isManager, actor, save } from '../store.js';
import { validateMeetingRequest, URGENCIES } from '../logic.js';
import { newMeeting, suggestedAgenda } from '../plan.js';

const checks = (name, values, checked) => values.map((x) =>
  `<label class="tick"><input type="checkbox" name="${name}" value="${esc(x)}" ${checked ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('');

export function render(container, { topics = '', vendorId = '', date = '', goLive = false } = {}) {
  const manager = isManager();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const slots = `<p class="label">Time slots: 3 to 5, on at least 3 different days</p>
    <div class="slots">${[1, 2, 3, 4, 5].map((n) => `<div class="slot"><span>Option ${n}</span><input type="date" aria-label="Date ${n}" value="${n === 1 ? esc(date) : ''}"><input type="time" aria-label="Time ${n}"></div>`).join('')}</div>
    <label for="timezone">Your time zone</label><input id="timezone" value="${esc(zone)}">`;
  const when = `<div class="grid-form"><label>Date<input type="date" id="date" min="${today}" value="${esc(date)}"></label><label>Time<input type="time" id="time" value="10:00"></label></div>`;

  container.innerHTML = `<button class="back">${icon('back')}Back</button>
    <header class="page-head"><h1>${manager ? 'Schedule a meeting' : 'Request a meeting'}</h1></header><form class="panel" novalidate>
    ${manager ? '' : `<label class="switch"><input type="checkbox" id="notByEmail"><span></span>This can't be resolved by email</label>`}
    <div class="fields">${dropdown('vendor', 'Vendor', activeVendors().map((v) => [v.id, v.name]), vendorId, 'Choose a vendor')}</div>
    <div id="about-vendor"></div>
    <label for="topics">${manager ? 'Other topics' : 'What do you want to discuss?'}</label><textarea id="topics">${esc(topics)}</textarea>
    ${manager ? when : `<p class="label">Urgency</p>${segmented('urgency', 'Urgency', URGENCIES.map((u) => [u, u]), 'Medium')}${slots}`}
    <p><button class="primary">${manager ? 'Create meeting' : 'Send request'}</button></p><div id="errors" aria-live="polite"></div></form>`;
  container.querySelector('.back').onclick = () => go(vendorId ? 'vendors' : 'home', vendorId ? { vendorId } : {});
  const form = container.querySelector('form');
  const value = (id) => form.querySelector(`#${id}`)?.value || '';
  const picked = (name) => [...form.querySelectorAll(`[name=${name}]:checked`)].map((el) => el.value);
  const aboutVendor = () => {
    const v = activeVendors().find((x) => x.id === value('vendor'));
    const box = form.querySelector('#about-vendor');
    if (!v) { box.innerHTML = ''; return; }
    const agenda = manager ? suggestedAgenda(v, tickets, today) : [];
    const people = v.contacts.filter((c) => c.meetings).map((c) => c.name);
    box.innerHTML = `${manager ? `<p class="label">Suggested agenda</p>${agenda.length ? checks('agenda', agenda, true) : '<p class="muted">Nothing pending with this vendor.</p>'}` : ''}
      <p class="label">Invite from ${esc(v.name)}</p>${people.length ? checks('invitee', people, false) : '<p class="muted">No contact is marked for meetings.</p>'}`;
  };
  wireControls(form, (id) => { if (id === 'vendor') aboutVendor(); });
  aboutVendor();

  form.onsubmit = (e) => {
    e.preventDefault();
    const vendor = activeVendors().find((v) => v.id === value('vendor'));
    const options = [...form.querySelectorAll('.slot')].map((row) => {
      const [d, t] = row.querySelectorAll('input');
      return { date: d.value, time: t.value };
    }).filter((s) => s.date && s.time);
    const list = [...picked('agenda'), value('topics').trim()].filter(Boolean);
    const errors = manager
      ? [!list.length && 'Add at least one topic.', (!value('date') || !value('time')) && 'Choose a date and time.', value('date') && value('date') < today && 'Choose today or a later date.'].filter(Boolean)
      : validateMeetingRequest({ topics: value('topics'), urgency: value('urgency'), timezone: value('timezone'),
        notByEmail: form.querySelector('#notByEmail').checked, slots: options }, today);
    if (!vendor) errors.unshift('Choose a vendor.');
    if (errors.length) {
      form.querySelector('#errors').innerHTML = `<ul class="errors">${errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      return;
    }
    newMeeting({ vendorId: vendor.id, topics: list, invitees: picked('invitee'), requester: actor().name, goLive,
      ...(manager ? { date: value('date'), time: value('time') } : { slots: options, urgency: value('urgency'), timezone: value('timezone') }) }, meetings);
    save();
    form.className = 'panel done-card';
    form.innerHTML = `<span class="done-tick">${icon('check')}</span><h2>${manager ? `Meeting set for ${shortDate(value('date'))}` : `Request sent to ${esc(vendor.name)}`}</h2>
      <p>${manager ? 'It is now on the calendar.' : 'The vendor manager is copied. The vendor will pick one of your slots.'}</p><p class="muted">Demo only: no email or invitation was sent.</p>`;
  };
}
