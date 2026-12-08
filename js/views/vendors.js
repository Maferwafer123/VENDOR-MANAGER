import { go } from '../app.js';
import { esc, icon, mark, person, plural, shortDate } from '../ui.js';
import { vendors, tickets, today } from '../data.js';
import { isManager, activeVendors, save } from '../store.js';
import { pendingTickets, upcomingDates } from '../logic.js';
import { ticketRow, openTickets } from './tickets.js';
import { vendorForm } from './vendor-form.js';
import { documentsTab, wireDocuments } from './documents.js';
import { onboardingTab, wireOnboarding } from './onboarding.js';
import { renewalTab } from './renewal.js';
import { feedbackTab, wireFeedback } from './feedback.js';
import { stepsDone, STEPS } from '../plan.js';

let showArchived = false;
const daysTo = (date) => Math.round((new Date(date) - new Date(today)) / 86400000);

export function render(container, { vendorId, add, edit, tab } = {}) {
  const v = vendors.find((x) => x.id === vendorId);
  if (isManager() && (add || (edit && v))) return vendorForm(container, edit ? v : null);
  if (v) return record(container, v, tab);

  const archived = vendors.length - activeVendors().length;
  const shown = showArchived ? vendors : activeVendors();
  container.innerHTML = `<header class="page-head head-row"><div><h1>Vendors</h1><p>${plural(activeVendors().length, 'active vendor')}${archived ? `, ${archived} archived` : ''}.</p></div>
      ${isManager() ? '<button class="primary" id="add">Add vendor</button>' : ''}</header>
    ${archived ? `<label class="switch"><input type="checkbox" id="archived" ${showArchived ? 'checked' : ''}><span></span>Show archived</label>` : ''}
    <div class="vendor-grid">${shown.map((x) => {
      const open = pendingTickets(tickets, { vendorId: x.id });
      const critical = open.filter((t) => t.urgency === 'Critical').length;
      const next = x.archived ? null : upcomingDates([x], today, 3650)[0];
      return `<button class="vcard ${x.archived ? 'archived' : ''}" data-id="${x.id}">
        <span class="vcard-top">${mark(x)}<span class="grow"><b>${esc(x.name)}</b><span class="muted">${x.archived ? 'Archived' : `Main contact: ${esc(x.contacts[0].name)}`}</span></span></span>
        <span class="chips">${x.products.map((p) => `<span class="chip">${esc(p[0])}</span>`).join('')}
          ${stepsDone(x) < STEPS.length ? `<span class="chip warn">Onboarding ${stepsDone(x)}/${STEPS.length}</span>` : ''}</span>
        <span class="vcard-foot"><span class="${critical ? 'red' : ''}">${plural(open.length, 'open ticket')}${critical ? `, ${critical} critical` : ''}</span>
          ${next ? `<span class="muted">${next.kind} in ${plural(next.daysLeft, 'day')}</span>` : ''}</span></button>`;
    }).join('') || '<p class="empty">No active vendors.</p>'}</div>`;
  container.querySelector('#add')?.addEventListener('click', () => go('vendors', { add: true }));
  container.querySelector('#archived')?.addEventListener('change', (e) => { showArchived = e.target.checked; go('vendors'); });
  container.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => go('vendors', { vendorId: b.dataset.id }); });
}

const table = (heads, rows) => `<div class="scroll"><table><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${
  rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c || '—')}</td>`).join('')}</tr>`).join('')}</table></div>`;
const panel = (title, body) => `<section class="panel"><h2>${title}</h2>${body}</section>`;
const fact = (term, value) => `<div><dt>${term}</dt><dd>${value}</dd></div>`;
const due = (date) => `${shortDate(date)}${daysTo(date) >= 0 ? ` <span class="muted">in ${plural(daysTo(date), 'day')}</span>` : ''}`;

const contactRow = (c, i) => `<li>${person(c.name)}<span class="grow"><b>${esc(c.name)}</b><span class="muted">${i + 1}. ${esc(c.level)}${c.title ? `, ${esc(c.title)}` : ''}</span>
    <span class="muted">${esc(c.email)}${c.phone ? `, ${esc(c.phone)}` : ''}</span></span>
  <span class="chips">${c.urgencies.map((u) => `<span class="urgency ${u}">${u}</span>`).join('') || '<span class="muted">No ticket emails</span>'}
    ${c.meetings ? '<span class="chip">Joins meetings</span>' : ''}</span></li>`;

function record(container, v, firstTab = 'Overview') {
  const open = pendingTickets(tickets, { vendorId: v.id });
  const tabs = {
    Overview: () => `${panel('Fees, renewal and SLA', `<dl class="facts">${fact('Fees', esc(v.fees || '—'))}${fact('Notice due by', due(v.noticeBy))}
        ${fact('Renewal', due(v.renewal))}${fact('SLA', esc(v.sla || '—'))}${fact('Keys last rotated', shortDate(v.keys.last))}${fact('Next key rotation', due(v.keys.next))}</dl>`)}
      ${panel('Products', table(['Product', 'Version', 'Purpose', 'Linked clients'], v.products))}
      ${panel('Why we chose this vendor', `<p>${esc(v.whyChosen || 'Not filled in yet.')}</p>`)}`,
    Contacts: () => panel('Escalation path', `<ol class="path">${v.contacts.map(contactRow).join('')}</ol>`),
    Documents: () => documentsTab(v),
    Onboarding: () => onboardingTab(v),
    Renewal: () => renewalTab(v),
    Feedback: () => feedbackTab(v),
    Tickets: () => panel('Pending tickets', `<div class="rows">${open.map(ticketRow).join('') || '<p class="empty">No pending tickets.</p>'}</div>`),
    Emails: () => panel('Recent emails', v.isNew ? '<p class="muted">No emails yet. Gmail connection comes in a later stage.</p>' : `<div class="mail">${person(v.contacts[0].name)}<p><b>${esc(v.contacts[0].name)}</b><br>Thanks, we are checking this and will confirm the next steps.</p></div>
      <p class="muted">Sample thread. Reading and replying with Gmail comes in a later stage.</p>`),
  };

  container.innerHTML = `<button class="back">${icon('back')}All vendors</button>
    <header class="record-head ${v.archived ? 'archived' : ''}">${mark(v, 'big')}<div class="grow"><h1>${esc(v.name)}</h1>
      <p class="muted">${v.archived ? 'Archived vendor. ' : ''}${esc(v.products.map((p) => p[0]).join(', '))}</p></div></header>
    <div class="record-actions">
      ${v.archived ? '' : `<button class="primary" id="new-ticket">New ticket</button><button class="secondary" id="new-meeting">${isManager() ? 'Schedule meeting' : 'Request meeting'}</button>`}
      ${isManager() ? `<button class="secondary" id="edit">Edit vendor</button><button class="secondary" id="archive">${v.archived ? 'Restore vendor' : 'Archive vendor'}</button>` : ''}</div>
    <div class="tabs" role="tablist">${Object.keys(tabs).map((name) => `<button role="tab" data-tab="${name}">${name}${name === 'Tickets' && open.length ? `<span class="count">${open.length}</span>` : ''}</button>`).join('')}</div>
    <div id="tab" role="tabpanel"></div>`;
  const body = container.querySelector('#tab');
  const buttons = [...container.querySelectorAll('[data-tab]')];
  const show = (button) => {
    buttons.forEach((b) => b.setAttribute('aria-selected', b === button));
    body.innerHTML = `<div class="reveal">${tabs[button.dataset.tab]()}</div>`;
    openTickets(body);
    const wire = { Documents: wireDocuments, Onboarding: wireOnboarding, Feedback: wireFeedback }[button.dataset.tab];
    wire?.(body, v, () => show(button));
  };
  buttons.forEach((b) => { b.onclick = () => show(b); });
  show(buttons.find((b) => b.dataset.tab === firstTab) || buttons[0]);
  container.querySelector('.back').onclick = () => go('vendors');
  container.querySelector('#new-ticket')?.addEventListener('click', () => go('ask', { report: true, vendorId: v.id }));
  container.querySelector('#new-meeting')?.addEventListener('click', () => go('meeting', { vendorId: v.id }));
  container.querySelector('#edit')?.addEventListener('click', () => go('vendors', { vendorId: v.id, edit: true }));
  container.querySelector('#archive')?.addEventListener('click', () => {
    v.archived = !v.archived;
    save();
    go('vendors', { vendorId: v.id });
  });
}
