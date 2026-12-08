import { go } from '../app.js';
import { esc, plural } from '../ui.js';
import { vendors, tickets, meetings, today } from '../data.js';
import { periodRange, pendingTickets, resolvedTickets, daysWaiting, STATUSES } from '../logic.js';
import { ticketRow, openTickets } from './tickets.js';
import { activeVendors, actor, isManager } from '../store.js';
import { calendarSection, wireCalendar } from './calendar.js';
import { canAnswer, withoutMeeting } from '../plan.js';

const WHO = ['Vendor', 'Vendor manager', 'Requester'];

export function render(container) {
  const pending = pendingTickets(tickets);
  const critical = pending.filter((t) => t.urgency === 'Critical');
  const longest = [...pending].sort((a, b) => daysWaiting(b, today) - daysWaiting(a, today));
  const attention = [...new Set([...critical, ...longest])].slice(0, 4);
  const resolved = resolvedTickets(tickets, periodRange('month', today)).length;
  const surveys = activeVendors().filter((v) => canAnswer(v.survey, actor().name));
  const alone = isManager() ? withoutMeeting(vendors, meetings, today) : [];
  const groups = WHO.map((label, i) => ({ label, n: pending.filter((t) => t.status === STATUSES[i]).length }));

  container.innerHTML = `<header class="page-head"><h1>${critical.length ? `${plural(critical.length, 'critical ticket')} open` : 'No critical tickets'}</h1>
    <p>${plural(pending.length, 'ticket')} pending, ${resolved} resolved this month.</p></header>
    <section class="panel"><h2>Who has the next move</h2>
      <div class="split">${groups.filter((g) => g.n).map((g) => `<button class="s${WHO.indexOf(g.label)}" style="flex-grow:${g.n}" data-status><b>${g.n}</b><span>${g.label}</span></button>`).join('')
        || '<p class="muted">Nothing is waiting on anyone.</p>'}</div></section>
    ${surveys.length ? `<section class="panel"><h2>Feedback surveys for you</h2><div class="row">${surveys.map((v) => `<button class="secondary" data-survey="${v.id}">${esc(v.name)}</button>`).join('')}</div></section>` : ''}
    ${alone.length ? `<p class="notice">No meeting this month with ${alone.map((v) => `<button data-meet="${v.id}">${esc(v.name)}</button>`).join(', ')}.</p>` : ''}
    <section class="panel"><h2>Needs attention</h2><div class="rows">${attention.map(ticketRow).join('') || '<p class="muted">All clear.</p>'}</div></section>
    <div id="calendar"></div>`;
  const calendar = container.querySelector('#calendar');
  const drawCalendar = () => { calendar.innerHTML = calendarSection(); wireCalendar(calendar, () => go('home')); };
  drawCalendar();
  container.querySelectorAll('[data-meet]').forEach((b) => { b.onclick = () => go('meeting', { vendorId: b.dataset.meet }); });
  container.querySelectorAll('[data-survey]').forEach((b) => { b.onclick = () => go('vendors', { vendorId: b.dataset.survey, tab: 'Feedback' }); });
  openTickets(container);
  container.querySelectorAll('[data-status]').forEach((b) => { b.onclick = () => go('tickets', { view: 'board' }); });
}
