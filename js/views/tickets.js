import { go } from '../app.js';
import { esc, icon, mark, person, urgency, plural, shortDate, dropdown, segmented, wireControls } from '../ui.js';
import { vendors, tickets, today } from '../data.js';
import { periodRange, pendingTickets, resolvedTickets, daysWaiting, vendorSummary, STATUSES } from '../logic.js';

const filters = { vendorId: '', period: 'month', view: 'board', from: '', to: '' };
const SHORT = ['Vendor', 'Vendor manager', 'Requester', 'Resolved'];
const vendorOf = (t) => vendors.find((v) => v.id === t.vendorId);
const statusIn = (t) => (t.resolvedAt ? 'Resolved' : t.status);
const waiting = (t) => (t.resolvedAt ? `Resolved ${shortDate(t.resolvedAt)}` : `${plural(daysWaiting(t, today), 'day')} waiting`);
const byWait = (a, b) => daysWaiting(b, today) - daysWaiting(a, today);

export const ticketRow = (t) => `<button class="trow" data-code="${t.code}">${mark(vendorOf(t), 'small')}
  <span class="grow"><b>${esc(t.title)}</b><span class="muted">${t.code}, ${esc(t.requester)}</span></span>
  ${urgency(t.urgency)}<span class="age">${waiting(t)}</span></button>`;

export function openTickets(root) {
  root.querySelectorAll('[data-code]').forEach((b) => { b.onclick = () => drawer(tickets.find((t) => t.code === b.dataset.code)); });
}

export function render(container, { code, view } = {}) {
  if (view) filters.view = view;
  const range = periodRange(filters.period, today, filters);
  const scope = { vendorId: filters.vendorId, ...range };
  const shown = [...pendingTickets(tickets, scope).sort(byWait), ...resolvedTickets(tickets, scope)];

  container.innerHTML = `<header class="page-head head-row"><div><h1>Tickets</h1>
    <p>Pending tickets always show. The period (${shortDate(range.from)} to ${shortDate(range.to)}) applies to resolved tickets and response time.</p></div>
    <button class="primary" id="new-ticket">New ticket</button></header>
    <div class="toolbar">
      ${dropdown('vendorId', 'Vendor', [['', 'All vendors'], ...vendors.map((v) => [v.id, v.name])], filters.vendorId)}
      ${dropdown('period', 'Period', [['week', 'This week'], ['month', 'This month'], ['year', 'This year'], ['custom', 'Custom']], filters.period)}
      ${filters.period === 'custom' ? `<input type="date" id="from" aria-label="From" value="${range.from}"><input type="date" id="to" aria-label="To" value="${range.to}">` : ''}
      <span class="spacer"></span>
      ${segmented('view', 'View', [['board', 'Board'], ['vendor', 'By vendor']], filters.view)}
    </div><div id="body"></div>`;
  const apply = (id, value) => { filters[id] = value; setTimeout(() => go('tickets'), id === 'view' ? 220 : 0); };
  wireControls(container, apply);
  container.querySelector('#new-ticket').onclick = () => go('ask', { report: true, vendorId: filters.vendorId });
  container.querySelectorAll('input[type=date]').forEach((el) => { el.onchange = () => apply(el.id, el.value); });

  const body = container.querySelector('#body');
  if (filters.view === 'board') board(body, shown);
  else compare(body, shown, range);
  if (code) drawer(tickets.find((t) => t.code === code));
}

function board(body, shown) {
  body.innerHTML = `<div class="board">${STATUSES.map((status, i) => {
    const items = shown.filter((t) => statusIn(t) === status);
    return `<section class="lane s${i}"><h2><span class="dot"></span>${i < 3 ? `Pending: ${SHORT[i].toLowerCase()}` : 'Resolved'}<span class="count">${items.length}</span></h2>
      ${items.map((t) => `<button class="tcard" data-code="${t.code}">
        <span class="tcard-top">${mark(vendorOf(t), 'small')}<span class="muted">${t.code}</span>${urgency(t.urgency)}</span>
        <b>${esc(t.title)}</b>
        <span class="tcard-foot">${person(t.requester)}<span class="muted">${waiting(t)}</span></span></button>`).join('')
        || '<p class="empty">Nothing here.</p>'}</section>`;
  }).join('')}</div>`;
  openTickets(body);
}

function compare(body, shown, range) {
  const rows = vendorSummary(vendors, tickets, range, today).filter((r) => !filters.vendorId || r.vendorId === filters.vendorId);
  const num = (value, v, key, label, red) => `<button class="metric${red && value ? ' red' : ''}" data-v="${v}" data-k="${key}" ${value ? '' : 'disabled'}><b>${value}</b><span>${label}</span></button>`;
  const types = [...new Set(shown.map((t) => t.type))]
    .map((type) => ({ type, open: shown.filter((t) => t.type === type && !t.resolvedAt).length, done: shown.filter((t) => t.type === type && t.resolvedAt).length }))
    .sort((a, b) => b.open + b.done - a.open - a.done);
  const most = Math.max(1, ...types.map((x) => x.open + x.done));

  body.innerHTML = `<div class="compare">${rows.map((r) => `<section class="panel vrow">
      <div class="vrow-name">${mark(vendors.find((v) => v.id === r.vendorId))}<h2>${esc(r.name)}</h2></div>
      <div class="metrics">
        ${num(r.pending, r.vendorId, 'pending', 'Pending')}
        ${num(r.criticalPending, r.vendorId, 'critical', 'Critical', true)}
        ${num(r.resolved, r.vendorId, 'resolved', 'Resolved')}
        <div class="metric static"><b>${r.oldestWaitingDays === null ? '—' : `${r.oldestWaitingDays}d`}</b><span>Oldest waiting</span></div>
        <div class="metric static"><b>${r.avgResponseHours === null ? '—' : `${r.avgResponseHours}h`}</b><span>Avg. response</span></div>
      </div></section>`).join('')}</div>
    <div id="list"></div>
    <section class="panel"><h2>Tickets by type</h2>
      <p class="legend"><span class="key open"></span>Pending <span class="key done"></span>Resolved</p>
      ${types.map((x) => `<div class="bar-row"><span>${esc(x.type)}</span><span class="bar">
        <i class="open" style="width:${(x.open / most) * 100}%"></i><i class="done" style="width:${(x.done / most) * 100}%"></i></span>
        <span class="muted">${x.open} / ${x.done}</span></div>`).join('') || '<p class="muted">No tickets in this period.</p>'}</section>`;

  const match = { pending: (t) => !t.resolvedAt, critical: (t) => !t.resolvedAt && t.urgency === 'Critical', resolved: (t) => t.resolvedAt };
  const names = { pending: 'Pending', critical: 'Critical pending', resolved: 'Resolved' };
  body.querySelectorAll('[data-k]').forEach((b) => {
    b.onclick = () => {
      const { v, k } = b.dataset;
      const list = body.querySelector('#list');
      const items = shown.filter((t) => t.vendorId === v).filter(match[k]);
      body.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('picked', x === b));
      list.innerHTML = `<section class="panel reveal"><h2>${names[k]}: ${esc(vendors.find((x) => x.id === v).name)}</h2><div class="rows">${items.map(ticketRow).join('')}</div></section>`;
      openTickets(list);
      list.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  });
}

const STATE = { answered: ['check', 'Answered'], partial: ['half', 'Partly answered'], pending: ['clock', 'No answer yet'] };

function drawer(t) {
  const panel = document.getElementById('drawer');
  const step = STATUSES.indexOf(statusIn(t));
  const vendor = vendorOf(t);
  panel.innerHTML = `<div class="drawer-body"><div class="drawer-head">${mark(vendor)}<div class="grow"><span class="muted">${t.code}, ${esc(vendor.name)}</span><h2>${esc(t.title)}</h2></div>
      <button class="icon-button" id="close" aria-label="Close">${icon('close')}</button></div>
    <p class="meta">${urgency(t.urgency)}<span class="chip">${esc(t.type)}</span><span class="chip">${waiting(t)}</span></p>
    <ol class="chain" aria-label="Status">${STATUSES.map((s, i) => `<li class="${i < step || step === 3 ? 'past' : ''}${i === step ? ' now' : ''}" ${i === step ? 'aria-current="step"' : ''}>
      <span class="link">${i < step || step === 3 ? icon('check') : ''}</span>${SHORT[i]}</li>`).join('')}</ol>
    <p class="now-text">${statusIn(t)}</p>
    <h3>Points</h3>
    <ul class="points">${t.points.map((p) => `<li class="${p.state}">${icon(STATE[p.state][0])}<span class="grow">${esc(p.text)}</span><span class="state">${STATE[p.state][1]}</span></li>`).join('')}</ul>
    <h3>Dates</h3>
    <dl class="facts"><div><dt>Opened</dt><dd>${shortDate(t.createdAt)} by ${esc(t.requester)}</dd></div>
      ${t.resolvedAt ? `<div><dt>Resolved</dt><dd>${shortDate(t.resolvedAt)}</dd></div>` : `<div><dt>Waiting since</dt><dd>${shortDate(t.waitingSince)}</dd></div>`}</dl></div>`;
  panel.querySelector('#close').onclick = () => panel.close();
  panel.onclick = (e) => { if (e.target === panel) panel.close(); };
  panel.showModal();
}
