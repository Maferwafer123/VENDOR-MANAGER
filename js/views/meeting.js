import { go } from '../app.js';
import { esc, icon, dropdown, segmented, wireControls } from '../ui.js';
import { today } from '../data.js';
import { activeVendors } from '../store.js';
import { validateMeetingRequest, URGENCIES } from '../logic.js';

export function render(container, { topics = '' } = {}) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  container.innerHTML = `<button class="back">${icon('back')}Back</button>
    <header class="page-head"><h1>Request a meeting</h1></header><form class="panel">
    <label class="switch"><input type="checkbox" id="notByEmail"><span></span>This can't be resolved by email</label>
    <div class="fields">${dropdown('vendor', 'Vendor', activeVendors().map((v) => [v.id, v.name]), '', 'Choose a vendor')}</div>
    <label for="topics">What do you want to discuss?</label><textarea id="topics">${esc(topics)}</textarea>
    <p class="label">Urgency</p>${segmented('urgency', 'Urgency', URGENCIES.map((u) => [u, u]), 'Medium')}
    <p class="label">Time slots: 3 to 5, on at least 3 different days</p>
    <div class="slots">${[1, 2, 3, 4, 5].map((n) => `<div class="slot"><span>Option ${n}</span><input type="date" aria-label="Date ${n}"><input type="time" aria-label="Time ${n}"></div>`).join('')}</div>
    <label for="timezone">Your time zone</label><input id="timezone" value="${esc(zone)}">
    <p><button class="primary">Send request</button></p><div id="errors" aria-live="polite"></div></form>`;
  container.querySelector('.back').onclick = () => go('ask', { question: topics });
  const form = container.querySelector('form');
  wireControls(form);
  form.onsubmit = (e) => {
    e.preventDefault();
    const value = (id) => form.querySelector(`#${id}`).value;
    const slots = [...form.querySelectorAll('.slot')].map((row) => {
      const [date, time] = row.querySelectorAll('input');
      return { date: date.value, time: time.value };
    });
    const vendor = activeVendors().find((v) => v.id === value('vendor'));
    const errors = validateMeetingRequest({ topics: value('topics'), urgency: value('urgency'), timezone: value('timezone'),
      notByEmail: form.querySelector('#notByEmail').checked, slots }, today);
    if (!vendor) errors.unshift('Choose a vendor.');
    if (errors.length) {
      form.querySelector('#errors').innerHTML = `<ul class="errors">${errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      return;
    }
    form.className = 'panel done-card';
    form.innerHTML = `<span class="done-tick">${icon('check')}</span><h2>Request sent to ${esc(vendor.name)}</h2>
      <p>The vendor manager is copied. The vendor will pick one of your slots.</p><p class="muted">Demo only: no email was sent.</p>`;
  };
}
