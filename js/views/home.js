import { go } from '../app.js';
import { esc, mark, plural, shortDate } from '../ui.js';
import { vendors, tickets, today } from '../data.js';
import { periodRange, pendingTickets, resolvedTickets, daysWaiting, upcomingDates, STATUSES } from '../logic.js';
import { ticketRow, openTickets } from './tickets.js';
import { activeVendors } from '../store.js';

const WHO = ['Vendor', 'Vendor manager', 'Requester'];

export function render(container) {
  const pending = pendingTickets(tickets);
  const critical = pending.filter((t) => t.urgency === 'Critical');
  const longest = [...pending].sort((a, b) => daysWaiting(b, today) - daysWaiting(a, today));
  const attention = [...new Set([...critical, ...longest])].slice(0, 4);
  const resolved = resolvedTickets(tickets, periodRange('month', today)).length;
  const dates = upcomingDates(activeVendors(), today, 60);
  const groups = WHO.map((label, i) => ({ label, n: pending.filter((t) => t.status === STATUSES[i]).length }));

  container.innerHTML = `<header class="page-head"><h1>${critical.length ? `${plural(critical.length, 'critical ticket')} open` : 'No critical tickets'}</h1>
    <p>${plural(pending.length, 'ticket')} pending, ${resolved} resolved this month.</p></header>
    <section class="panel"><h2>Who has the next move</h2>
      <div class="split">${groups.filter((g) => g.n).map((g) => `<button class="s${WHO.indexOf(g.label)}" style="flex-grow:${g.n}" data-status><b>${g.n}</b><span>${g.label}</span></button>`).join('')
        || '<p class="muted">Nothing is waiting on anyone.</p>'}</div></section>
    <div class="two">
      <section class="panel"><h2>Needs attention</h2><div class="rows">${attention.map(ticketRow).join('') || '<p class="muted">All clear.</p>'}</div></section>
      <section class="panel"><h2>Coming up in 60 days</h2><ol class="timeline">${dates.map((d) => `<li class="${d.daysLeft <= 30 ? 'soon' : ''}">
        <button data-vendor="${d.vendorId}">${mark(vendors.find((v) => v.id === d.vendorId), 'small')}
        <span class="grow"><b>${d.kind}</b><span class="muted">${esc(d.name)}, ${shortDate(d.date)}</span></span>
        <span class="left">${d.daysLeft ? plural(d.daysLeft, 'day') : 'Today'}</span></button></li>`).join('') || '<li class="muted">No dates coming up.</li>'}</ol></section>
    </div>`;
  openTickets(container);
  container.querySelectorAll('[data-status]').forEach((b) => { b.onclick = () => go('tickets', { view: 'board' }); });
  container.querySelectorAll('[data-vendor]').forEach((b) => { b.onclick = () => go('vendors', { vendorId: b.dataset.vendor }); });
}
