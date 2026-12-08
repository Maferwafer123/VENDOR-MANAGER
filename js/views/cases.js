import { esc, go } from '../app.js';
import { vendors, tickets, today } from '../data.js';
import { periodRange, pendingTickets, resolvedTickets, daysWaiting, vendorSummary, STATUSES } from '../logic.js';

const filters = { vendorId: '', period: 'month', view: 'vendor', from: '', to: '' };
const nameOf = (id) => vendors.find((v) => v.id === id).name;
const dash = (value, unit) => (value === null ? '—' : `${value} ${value === 1 && unit === 'days' ? 'day' : unit}`);
const options = (items, selected) => items.map(([value, label]) =>
  `<option value="${value}"${value === selected ? ' selected' : ''}>${esc(label)}</option>`).join('');
const byWait = (a, b) => daysWaiting(b, today) - daysWaiting(a, today);

export function render(container, { code } = {}) {
  if (code) return detail(container, tickets.find((t) => t.code === code));
  const range = periodRange(filters.period, today, filters);
  const scope = { vendorId: filters.vendorId, ...range };
  const shown = [...pendingTickets(tickets, scope).sort(byWait), ...resolvedTickets(tickets, scope)];

  container.innerHTML = `<h1>Cases</h1><div class="card row">
    <label>Vendor</label><select data-f="vendorId">${options([['', 'All'], ...vendors.map((v) => [v.id, v.name])], filters.vendorId)}</select>
    <label>Period</label><select data-f="period">${options([['week', 'This week'], ['month', 'This month'], ['year', 'This year'], ['custom', 'Custom']], filters.period)}</select>
    ${filters.period === 'custom' ? `<input type="date" data-f="from" value="${range.from}"><input type="date" data-f="to" value="${range.to}">` : ''}
    <label>View</label><select data-f="view">${options([['vendor', 'By vendor'], ['status', 'By status']], filters.view)}</select></div>
    <p class="muted">Pending cases always show. The period (${range.from} to ${range.to}) applies to resolved cases and response time.</p>
    <div id="body"></div><div id="list"></div>`;
  container.querySelectorAll('[data-f]').forEach((el) => {
    el.onchange = () => { filters[el.dataset.f] = el.value; go('cases'); };
  });
  const body = container.querySelector('#body');
  if (filters.view === 'status') return byStatus(body, shown);

  const rows = vendorSummary(vendors, tickets, range, today).filter((r) => !filters.vendorId || r.vendorId === filters.vendorId);
  const num = (value, vendorId, key, red) => `<button class="link${red && value ? ' red' : ''}" data-v="${vendorId}" data-k="${key}">${value}</button>`;
  const single = filters.vendorId;
  body.innerHTML = `<div class="card scroll"><table><tr><th>Vendor</th><th>Pending issues</th><th>Critical pending</th><th>Oldest waiting</th><th>Avg. response time</th><th>Resolved</th></tr>
    ${rows.map((r) => `<tr><td>${esc(r.name)}</td><td>${num(r.pending, r.vendorId, 'pending')}</td><td>${num(r.criticalPending, r.vendorId, 'critical', true)}</td>
      <td>${dash(r.oldestWaitingDays, 'days')}</td><td>${dash(r.avgResponseHours, 'h')}</td><td>${num(r.resolved, r.vendorId, 'resolved')}</td></tr>`).join('')}</table></div>
    ${single ? `<div class="card scroll"><table><tr>${STATUSES.map((s) => `<th>${s}</th>`).join('')}</tr>
      <tr>${STATUSES.map((s, i) => `<td>${num(shown.filter((t) => statusIn(t) === s).length, single, s, i === 0)}</td>`).join('')}</tr></table></div>` : ''}
    <div class="card scroll"><h2>Cases by type</h2><table><tr><th>Type</th><th>Pending</th><th>Resolved</th></tr>
      ${[...new Set(shown.map((t) => t.type))].map((type) => `<tr><td>${esc(type)}</td><td>${shown.filter((t) => t.type === type && !t.resolvedAt).length}</td>
      <td>${shown.filter((t) => t.type === type && t.resolvedAt).length}</td></tr>`).join('')}</table></div>`;

  body.querySelectorAll('[data-k]').forEach((b) => {
    b.onclick = () => {
      const { v, k } = b.dataset;
      const match = { pending: (t) => !t.resolvedAt, critical: (t) => !t.resolvedAt && t.urgency === 'Critical', resolved: (t) => t.resolvedAt };
      list(container.querySelector('#list'), shown.filter((t) => t.vendorId === v).filter(match[k] || ((t) => statusIn(t) === k)));
    };
  });
}

const statusIn = (t) => (t.resolvedAt ? 'Resolved' : t.status);
const waiting = (t) => (t.resolvedAt ? `resolved ${t.resolvedAt}` : `${daysWaiting(t, today)} ${daysWaiting(t, today) === 1 ? 'day' : 'days'} waiting`);

function list(target, items) {
  target.innerHTML = `<div class="card scroll"><table><tr><th>Ticket</th><th>Name</th><th>Urgency</th><th>Status</th><th>Requester</th><th>Time</th></tr>
    ${items.map((t) => `<tr><td><button class="link" data-code="${t.code}">${t.code}</button></td><td>${esc(t.title)}</td>
      <td><span class="tag ${t.urgency}">${t.urgency}</span></td><td>${statusIn(t)}</td><td>${esc(t.requester)}</td><td>${waiting(t)}</td></tr>`).join('')
      || '<tr><td colspan="6">No cases.</td></tr>'}</table></div>`;
  open(target);
  target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function byStatus(target, items) {
  target.innerHTML = `<div class="columns">${STATUSES.map((s, i) => `<section class="card"><h3 class="${i === 0 ? 'red' : ''}">${s}</h3>
    ${items.filter((t) => statusIn(t) === s).map((t) => `<button class="ticket" data-code="${t.code}"><b>${t.code}</b> <span class="tag ${t.urgency}">${t.urgency}</span><br>
      ${esc(t.title)}<br><span class="muted">${esc(nameOf(t.vendorId))} · ${waiting(t)}</span></button>`).join('') || '<p class="muted">No cases.</p>'}</section>`).join('')}</div>`;
  open(target);
}

function open(target) {
  target.querySelectorAll('[data-code]').forEach((b) => { b.onclick = () => go('cases', { code: b.dataset.code }); });
}

function detail(container, t) {
  container.innerHTML = `<button class="link">← All cases</button><h1>${t.code} · ${esc(t.title)}</h1>
    <section class="card"><p>${esc(nameOf(t.vendorId))} · ${esc(t.type)} · <span class="tag ${t.urgency}">${t.urgency}</span></p>
    <p><b>Status:</b> ${statusIn(t)} · ${waiting(t)}</p><p><b>Requested by:</b> ${esc(t.requester)}</p>
    <table><tr><th>#</th><th>Point</th><th>State</th></tr>${t.points.map((p, i) => `<tr><td>${i + 1}</td><td>${esc(p.text)}</td><td>${p.state}</td></tr>`).join('')}</table></section>`;
  container.querySelector('.link').onclick = () => go('cases');
}
