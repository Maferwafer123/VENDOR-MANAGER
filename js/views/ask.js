import { go } from '../app.js';
import { esc, icon, dropdown, segmented, wireControls } from '../ui.js';
import { vendors, tickets, knowledge, today } from '../data.js';
import { activeVendors, actor, save } from '../store.js';
import { findAnswer, recipients, toPoints, nextTicketCode, URGENCIES, STATUSES } from '../logic.js';

const TYPES = ['Outage', 'Integration', 'Reporting', 'Billing', 'Security / keys', 'Contract', 'Other'];
const pairs = (items) => items.map((x) => [x, x]);

export function render(container, { question = '', report, vendorId = '' } = {}) {
  container.innerHTML = `<div class="hero"><h1>Ask anything about our vendors</h1>
      <p>Every answer comes with its source. No source, no answer.</p>
      <form id="ask" class="askbar">${icon('search')}<input id="q" aria-label="Your question" placeholder="When does the Acme contract expire?" value="${esc(question)}"><button class="primary">Ask</button></form>
      <div class="tries">${knowledge.map((k) => `<button type="button" class="try">${esc(k.question)}</button>`).join('')}</div></div>
    <div id="result" aria-live="polite"></div>
    <button class="report" id="report"><span class="report-icon">${icon('alert')}</span><span class="grow"><b>Report an issue</b><span class="muted">Something broken? Send it to the vendor.</span></span></button>`;
  const result = container.querySelector('#result');
  const input = container.querySelector('#q');

  const answer = () => {
    if (!input.value.trim()) return;
    const found = findAnswer(input.value, knowledge);
    if (found) {
      result.innerHTML = `<section class="panel answer"><p class="answer-text">${esc(found.answer)}</p>
        <details><summary>${icon('doc')}${esc(found.source)}</summary><blockquote>${esc(found.excerpt)}</blockquote></details></section>`;
      return;
    }
    result.innerHTML = `<section class="panel answer"><p class="answer-text">We don't have accurate information on this.</p>
      <div class="row"><button class="primary" id="escalate">Escalate</button><button class="secondary" id="meet">Request a meeting</button></div></section>`;
    result.querySelector('#escalate').onclick = () => escalate(result, input.value, false);
    result.querySelector('#meet').onclick = () => go('meeting', { topics: input.value });
  };

  container.querySelector('#ask').onsubmit = (e) => { e.preventDefault(); answer(); };
  container.querySelectorAll('.try').forEach((b) => { b.onclick = () => { input.value = b.textContent; answer(); }; });
  container.querySelector('#report').onclick = () => escalate(result, '', true);
  if (report) {
    escalate(result, '', true, vendorId);
    result.querySelector('h2').textContent = 'New ticket';
    // After the router has reset the scroll position.
    setTimeout(() => result.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }
}

function escalate(result, text, isReport, vendorId = '') {
  result.innerHTML = `<form class="panel"><h2>${isReport ? 'Report an issue' : 'Escalate your question'}</h2>
    <div class="fields">
      ${dropdown('vendor', 'Vendor', activeVendors().map((v) => [v.id, v.name]), vendorId, 'Choose a vendor')}
      ${dropdown('type', 'Type', pairs(TYPES), isReport ? 'Outage' : 'Other')}
      ${isReport ? '' : dropdown('to', 'Send to', [['vendor', 'The vendor'], ['about', 'Vendor manager (it is about the vendor)']], 'vendor')}
    </div>
    <p class="label">Urgency</p>${segmented('urgency', 'Urgency', pairs(URGENCIES), 'Medium')}
    <label for="text">${isReport ? 'What is happening?' : 'Your question'}</label><textarea id="text">${esc(text)}</textarea>
    <p><button class="primary">Preview</button></p><div id="preview"></div></form>`;
  const form = result.querySelector('form');
  const preview = form.querySelector('#preview');
  wireControls(form);
  form.oninput = (e) => { if (!preview.contains(e.target)) preview.innerHTML = ''; };
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  form.onsubmit = (e) => {
    e.preventDefault();
    const value = (id) => form.querySelector(`#${id}`)?.value;
    const vendor = activeVendors().find((v) => v.id === value('vendor'));
    const points = toPoints(value('text'));
    const errors = [!vendor && 'Choose a vendor.', !points.length && 'Write at least one question or fact.'].filter(Boolean);
    if (errors.length) { preview.innerHTML = `<p class="errors">${errors.join(' ')}</p>`; return; }
    preview.innerHTML = `<div class="reveal"><h3>Is this what you mean? Edit any line.</h3>
      <ol class="draft">${points.map((p, i) => `<li><input class="point" aria-label="Point ${i + 1}" value="${esc(p)}"></li>`).join('')}</ol>
      <p class="muted">${value('to') === 'about' ? 'Goes to the vendor manager.' : `Goes to ${esc(recipients(vendor, value('urgency')).map((c) => `${c.name} (${c.level})`).join(', '))}, copying the vendor manager.`}</p>
      <button type="button" class="primary" id="send">${icon('send')}Approve and send</button></div>`;
    preview.querySelector('#send').onclick = () => {
      const lines = [...preview.querySelectorAll('.point')].map((i) => i.value.trim()).filter(Boolean);
      if (!lines.length) return;
      const about = value('to') === 'about';
      const code = nextTicketCode(vendor, tickets);
      tickets.push({
        code, vendorId: vendor.id, title: lines[0], type: value('type'),
        urgency: value('urgency'), status: STATUSES[about ? 1 : 0], requester: actor().name, about,
        messages: [{ type: about ? 'question' : 'sent', by: actor().name, at: today, text: lines.map((line, i) => `${i + 1}. ${line}`).join('\n') }],
        createdAt: today, waitingSince: today, resolvedAt: null, responseHours: null,
        points: lines.map((line) => ({ text: line, state: 'pending' })),
      });
      save();
      result.innerHTML = `<section class="panel done-card"><span class="done-tick">${icon('check')}</span>
        <h2>Ticket ${code} created</h2><p>${about ? 'It goes to the vendor manager.' : `It goes to ${esc(vendor.name)}, copying the vendor manager.`}</p>
        <p class="muted">Demo only: no email was sent.</p><button class="secondary" id="see">See ticket</button></section>`;
      result.querySelector('#see').onclick = () => go('tickets', { code, view: 'board' });
    };
  };
}
