import { esc, go } from '../app.js';
import { vendors, today } from '../data.js';
import { validateMeetingRequest, URGENCIES } from '../logic.js';

export function render(container, { topics = '' } = {}) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  container.innerHTML = `<button class="link">← Back</button><h1>Request a meeting</h1><form class="card">
    <label class="check"><input type="checkbox" id="notByEmail"> This can't be resolved by email</label>
    <label>Vendor</label><select id="vendor">${vendors.map((v) => `<option value="${v.id}">${esc(v.name)}</option>`).join('')}</select>
    <label>What do you want to discuss?</label><textarea id="topics">${esc(topics)}</textarea>
    <label>Urgency</label><select id="urgency">${URGENCIES.map((u) => `<option>${u}</option>`).join('')}</select>
    <label>Time slots (3 to 5, on at least 3 different days)</label>
    ${[1, 2, 3, 4, 5].map((n) => `<div class="row slot"><span>${n}.</span><input type="date" aria-label="Date ${n}"><input type="time" aria-label="Time ${n}"></div>`).join('')}
    <label>Your time zone</label><input id="timezone" value="${esc(zone)}">
    <p><button class="primary">Send request</button></p><div id="errors"></div></form>`;
  container.querySelector('.link').onclick = () => go('ask', { question: topics });
  const form = container.querySelector('form');
  form.onsubmit = (e) => {
    e.preventDefault();
    const value = (id) => form.querySelector(`#${id}`).value;
    const slots = [...form.querySelectorAll('.slot')].map((row) => {
      const [date, time] = row.querySelectorAll('input');
      return { date: date.value, time: time.value };
    });
    const errors = validateMeetingRequest({ topics: value('topics'), urgency: value('urgency'), timezone: value('timezone'),
      notByEmail: form.querySelector('#notByEmail').checked, slots }, today);
    if (errors.length) {
      form.querySelector('#errors').innerHTML = `<ul class="errors">${errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      return;
    }
    const vendor = vendors.find((v) => v.id === value('vendor'));
    form.innerHTML = `<p><b>Request sent to ${esc(vendor.name)}</b>, copying the vendor manager. The vendor will pick one of your slots.</p><p class="muted">Demo only: no email was sent.</p>`;
  };
}
