import { go } from '../app.js';
import { esc, icon, mark, person, plural, shortDate } from '../ui.js';
import { vendors, tickets, today } from '../data.js';
import { pendingTickets, upcomingDates, newVendor } from '../logic.js';
import { ticketRow, openTickets } from './tickets.js';

const daysTo = (date) => Math.round((new Date(date) - new Date(today)) / 86400000);

export function render(container, { vendorId, add } = {}) {
  if (add) return addForm(container);
  const v = vendors.find((x) => x.id === vendorId);
  if (v) return record(container, v);

  container.innerHTML = `<header class="page-head head-row"><div><h1>Vendors</h1><p>${plural(vendors.length, 'vendor')} on file.</p></div><button class="primary" id="add">Add vendor</button></header>
    <div class="vendor-grid">${vendors.map((x) => {
      const open = pendingTickets(tickets, { vendorId: x.id });
      const critical = open.filter((t) => t.urgency === 'Critical').length;
      const next = upcomingDates([x], today, 3650)[0];
      return `<button class="vcard" data-id="${x.id}">
        <span class="vcard-top">${mark(x)}<span class="grow"><b>${esc(x.name)}</b><span class="muted">Main contact: ${esc(x.contacts[0][1])}</span></span></span>
        <span class="chips">${x.products.map((p) => `<span class="chip">${esc(p[0])}</span>`).join('')}</span>
        <span class="vcard-foot"><span class="${critical ? 'red' : ''}">${plural(open.length, 'open ticket')}${critical ? `, ${critical} critical` : ''}</span>
          ${next ? `<span class="muted">${next.kind} in ${plural(next.daysLeft, 'day')}</span>` : ''}</span></button>`;
    }).join('')}</div>`;
  container.querySelector('#add').onclick = () => go('vendors', { add: true });
  container.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => go('vendors', { vendorId: b.dataset.id }); });
}

const table = (heads, rows) => `<div class="scroll"><table><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${
  rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c || '—')}</td>`).join('')}</tr>`).join('')}</table></div>`;
const files = (items) => !items.length ? '<p class="muted">Nothing added yet.</p>' : `<ul class="files">${items.map((i) => `<li>${icon('doc')}<span>${esc(i)}</span></li>`).join('')}</ul>`;
const panel = (title, body) => `<section class="panel"><h2>${title}</h2>${body}</section>`;
const fact = (term, value) => `<div><dt>${term}</dt><dd>${value}</dd></div>`;
const due = (date) => `${shortDate(date)}${daysTo(date) >= 0 ? ` <span class="muted">in ${plural(daysTo(date), 'day')}</span>` : ''}`;

function record(container, v) {
  const open = pendingTickets(tickets, { vendorId: v.id });
  const tabs = {
    Overview: () => `${panel('Fees, renewal and SLA', `<dl class="facts">${fact('Fees', esc(v.fees || '—'))}${fact('Notice due by', due(v.noticeBy))}
        ${fact('Renewal', due(v.renewal))}${fact('SLA', esc(v.sla || '—'))}${fact('Keys last rotated', shortDate(v.keys.last))}${fact('Next key rotation', due(v.keys.next))}</dl>`)}
      ${panel('Products', table(['Product', 'Version', 'Purpose', 'Linked clients'], v.products))}
      ${panel('Why we chose this vendor', `<p>${esc(v.whyChosen || 'Not filled in yet.')}</p>`)}`,
    Contacts: () => panel('Escalation path', `<ol class="path">${v.contacts.map(([level, name, email]) =>
      `<li>${person(name)}<span class="grow"><b>${esc(name)}</b><span class="muted">${esc(level)}</span></span><span class="muted">${esc(email)}</span></li>`).join('')}</ol>`),
    Documents: () => `${panel('Contracts and compliance', files(v.documents))}${panel('Technical docs and report guides', files(v.guides))}`,
    Tickets: () => panel('Pending tickets', `<div class="rows">${open.map(ticketRow).join('') || '<p class="muted">No pending tickets.</p>'}</div>`),
    Emails: () => panel('Recent emails', v.isNew ? '<p class="muted">No emails yet. Gmail connection comes in a later stage.</p>' : `<div class="mail">${person(v.contacts[0][1])}<p><b>${esc(v.contacts[0][1])}</b><br>Thanks, we are checking this and will confirm the next steps.</p></div>
      <p class="muted">Sample thread. Reading and replying with Gmail comes in a later stage.</p>`),
  };

  container.innerHTML = `<button class="back">${icon('back')}All vendors</button>
    <header class="record-head">${mark(v, 'big')}<div class="grow"><h1>${esc(v.name)}</h1><p class="muted">${esc(v.products.map((p) => p[0]).join(', '))}</p></div><button class="primary" id="new-ticket">New ticket</button></header>
    <div class="tabs" role="tablist">${Object.keys(tabs).map((name) => `<button role="tab" data-tab="${name}">${name}${name === 'Tickets' && open.length ? `<span class="count">${open.length}</span>` : ''}</button>`).join('')}</div>
    <div id="tab" role="tabpanel"></div>`;
  const body = container.querySelector('#tab');
  const buttons = [...container.querySelectorAll('[data-tab]')];
  const show = (button) => {
    buttons.forEach((b) => b.setAttribute('aria-selected', b === button));
    body.innerHTML = `<div class="reveal">${tabs[button.dataset.tab]()}</div>`;
    openTickets(body);
  };
  buttons.forEach((b) => { b.onclick = () => show(b); });
  show(buttons[0]);
  container.querySelector('.back').onclick = () => go('vendors');
  container.querySelector('#new-ticket').onclick = () => go('ask', { report: true, vendorId: v.id });
}

const field = (id, label, { type = 'text', optional, wide } = {}) =>
  `<label class="${wide ? 'wide' : ''}">${label}${optional ? ' <span class="optional">(optional)</span>' : ''}<input id="${id}" type="${type}"></label>`;

function addForm(container) {
  container.innerHTML = `<button class="back">${icon('back')}All vendors</button>
    <header class="page-head"><h1>Add vendor</h1><p>Use made-up data: this demo forgets it when you reload the page.</p></header>
    <form novalidate>
      <section class="panel"><h2>Vendor and main contact</h2><div class="grid-form">
        ${field('name', 'Vendor name', { wide: true })}${field('contactName', 'Main contact')}${field('contactEmail', 'Contact email', { type: 'email' })}</div></section>
      <section class="panel"><h2>What we use it for</h2><div class="grid-form">
        ${field('product', 'Product')}${field('version', 'Version', { optional: true })}${field('purpose', 'Purpose', { wide: true })}
        ${field('clients', 'Linked clients', { optional: true, wide: true })}
        <label class="wide">Why we chose this vendor <span class="optional">(optional)</span><textarea id="whyChosen"></textarea></label></div></section>
      <section class="panel"><h2>Contract and dates</h2><div class="grid-form">
        ${field('fees', 'Fees', { optional: true })}${field('sla', 'SLA', { optional: true })}
        ${field('noticeBy', 'Notice due by', { type: 'date', optional: true })}${field('renewal', 'Renewal date', { type: 'date', optional: true })}
        ${field('nextKeys', 'Next key rotation', { type: 'date', optional: true })}
        <label class="wide">Contracts and documents <span class="optional">(optional, only file names are listed in this demo)</span><input id="documents" type="file" multiple></label></div></section>
      <div id="errors" aria-live="polite"></div>
      <p><button class="primary">Save vendor</button></p></form>`;
  container.querySelector('.back').onclick = () => go('vendors');
  const form = container.querySelector('form');
  form.onsubmit = (e) => {
    e.preventDefault();
    const fields = Object.fromEntries([...form.querySelectorAll('input:not([type=file]), textarea')].map((el) => [el.id, el.value]));
    fields.documents = [...form.querySelector('#documents').files].map((file) => file.name);
    const { vendor, errors } = newVendor(fields, vendors);
    if (errors.length) {
      const box = form.querySelector('#errors');
      box.innerHTML = `<ul class="errors">${errors.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    vendors.push(vendor);
    go('vendors', { vendorId: vendor.id });
  };
}
