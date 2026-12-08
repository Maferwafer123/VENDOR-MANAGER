import { esc, go } from '../app.js';
import { vendors, tickets, knowledge, today } from '../data.js';
import { findAnswer, toPoints, nextTicketCode, URGENCIES, STATUSES } from '../logic.js';

const TYPES = ['Outage', 'Integration', 'Reporting', 'Billing', 'Security / keys', 'Contract', 'Other'];
const options = (items, selected) => items.map(([value, label]) =>
  `<option value="${value}"${value === selected ? ' selected' : ''}>${label}</option>`).join('');

export function render(container, { report, question = '' } = {}) {
  container.innerHTML = `<h1>Ask anything about our vendors</h1>
    <form class="card" id="ask"><div class="row">
      <input class="grow" id="q" placeholder="When does the Acme contract expire?" value="${esc(question)}">
      <button class="primary">Ask</button></div>
      <p class="muted">Try: ${knowledge.map((k) => `<button type="button" class="link try">${esc(k.question)}</button>`).join(' · ')}</p></form>
    <div class="row card"><span class="grow">Something broken?</span><button id="report">Report an issue</button></div>
    <div id="result"></div>`;
  const result = container.querySelector('#result');
  const input = container.querySelector('#q');

  const answer = () => {
    if (!input.value.trim()) { result.innerHTML = ''; return; }
    const found = findAnswer(input.value, knowledge);
    if (found) {
      result.innerHTML = `<section class="card"><p>${esc(found.answer)}</p>
        <details><summary>Evidence: ${esc(found.source)}</summary><blockquote>${esc(found.excerpt)}</blockquote></details></section>`;
      return;
    }
    result.innerHTML = `<section class="card"><p><b>We don't have accurate information on this.</b></p>
      <div class="row"><button class="primary" id="escalate">Escalate</button><button id="meet">Request a meeting</button></div></section>`;
    result.querySelector('#escalate').onclick = () => escalate(result, input.value, false);
    result.querySelector('#meet').onclick = () => go('meeting', { topics: input.value });
  };

  container.querySelector('#ask').onsubmit = (e) => { e.preventDefault(); answer(); };
  container.querySelectorAll('.try').forEach((b) => { b.onclick = () => { input.value = b.textContent; answer(); }; });
  container.querySelector('#report').onclick = () => escalate(result, '', true);
  if (report) escalate(result, '', true);
}

function escalate(result, text, isReport) {
  result.innerHTML = `<form class="card"><h2>${isReport ? 'Report an issue' : 'Escalate your question'}</h2>
    <label>Vendor</label><select id="vendor">${options(vendors.map((v) => [v.id, esc(v.name)]))}</select>
    ${isReport ? '' : `<label>Who is this for?</label><select id="to">${options([['vendor', 'For the vendor'], ['about', 'About the vendor (goes to the vendor manager)']])}</select>`}
    <label>Type</label><select id="type">${options(TYPES.map((t) => [t, t]), isReport ? 'Outage' : 'Other')}</select>
    <label>Urgency</label><select id="urgency">${options(URGENCIES.map((u) => [u, u]), 'Medium')}</select>
    <label>${isReport ? 'What is happening?' : 'Your question'}</label><textarea id="text">${esc(text)}</textarea>
    <p><button class="primary">Preview</button></p><div id="preview"></div></form>`;
  const form = result.querySelector('form');
  const preview = form.querySelector('#preview');
  form.oninput = (e) => { if (!preview.contains(e.target)) preview.innerHTML = ''; };
  form.onsubmit = (e) => {
    e.preventDefault();
    const points = toPoints(form.querySelector('#text').value);
    if (!points.length) { preview.innerHTML = '<p class="errors">Write at least one question or fact.</p>'; return; }
    preview.innerHTML = `<h3>Is this what you mean? Edit any line.</h3>
      <ol>${points.map((p) => `<li><input class="point" style="width:100%" value="${esc(p)}"></li>`).join('')}</ol>
      <button type="button" class="primary" id="send">Approve and send</button>`;
    preview.querySelector('#send').onclick = () => {
      const lines = [...preview.querySelectorAll('.point')].map((i) => i.value.trim()).filter(Boolean);
      if (!lines.length) return;
      const vendor = vendors.find((v) => v.id === form.querySelector('#vendor').value);
      const about = form.querySelector('#to')?.value === 'about';
      const code = nextTicketCode(vendor, tickets);
      tickets.push({
        code, vendorId: vendor.id, title: lines[0], type: form.querySelector('#type').value,
        urgency: form.querySelector('#urgency').value, status: STATUSES[about ? 1 : 0], requester: 'You (demo)',
        createdAt: today, waitingSince: today, resolvedAt: null, responseHours: null,
        points: lines.map((line) => ({ text: line, state: 'pending' })),
      });
      result.innerHTML = `<section class="card"><p><b>Case ${code} created.</b> ${about ? 'It goes to the vendor manager.' : `It goes to ${esc(vendor.name)}, copying the vendor manager.`}</p>
        <p class="muted">Demo only: no email was sent.</p><button id="see">See case</button></section>`;
      result.querySelector('#see').onclick = () => go('cases', { code });
    };
  };
}
