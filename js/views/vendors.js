import { esc, go } from '../app.js';
import { vendors } from '../data.js';

const table = (heads, rows) => `<div class="scroll"><table><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${
  rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c || '—')}</td>`).join('')}</tr>`).join('')}</table></div>`;
const list = (items) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`;

export function render(container, { vendorId } = {}) {
  const v = vendors.find((x) => x.id === vendorId);
  if (!v) {
    container.innerHTML = `<h1>Vendors</h1>${vendors.map((x) => `<section class="card row">
      <div class="grow"><h2>${esc(x.name)}</h2><div class="muted">${esc(x.products.map((p) => p[0]).join(' · '))} — renews ${x.renewal}</div></div>
      <button data-id="${x.id}">Open record</button></section>`).join('')}`;
    container.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => go('vendors', { vendorId: b.dataset.id }); });
    return;
  }
  container.innerHTML = `<button class="link">← All vendors</button><h1>${esc(v.name)}</h1>
    ${card('Products', table(['Product', 'Version', 'Purpose', 'Linked clients'], v.products))}
    ${card('Why we chose this vendor', `<p>${esc(v.whyChosen)}</p>`)}
    ${card('Fees, renewal and SLA', `<p><b>Fees:</b> ${esc(v.fees)}</p><p><b>Renewal:</b> ${v.renewal} · <b>Notice due by:</b> ${v.noticeBy}</p>
      <p><b>SLA:</b> ${esc(v.sla)}</p><p><b>Keys:</b> last rotated ${v.keys.last}, next on ${v.keys.next}</p>`)}
    ${card('Contacts and escalation path', table(['Level', 'Name', 'Email'], v.contacts))}
    ${card('Documents', list(v.documents))}
    ${card('Technical docs and report guides', list(v.guides))}
    ${card('Recent emails', `<p><b>${esc(v.contacts[0][1])}:</b> Thanks, we are checking this and will confirm the next steps.</p>
      <div class="muted">Sample thread. Reading and replying with Gmail comes in a later stage.</div>`)}`;
  container.querySelector('.link').onclick = () => go('vendors');
}
