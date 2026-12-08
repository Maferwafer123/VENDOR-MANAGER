import { esc, plural, shortDate } from '../ui.js';
import { tickets, meetings, today } from '../data.js';
import { renewalSummary, addMonths, addDays } from '../plan.js';

const fact = (term, value) => `<div><dt>${term}</dt><dd>${value}</dd></div>`;
const list = (items, empty) => (items.length ? `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>` : `<p class="muted">${empty}</p>`);

export function renewalTab(v) {
  const s = renewalSummary(v, tickets, meetings, today);
  return `<section class="panel"><h2>Renewal dates</h2><dl class="facts">
      ${fact('Reminder, 1 month before', shortDate(v.noticeBy && addMonths(v.noticeBy, -1)))}
      ${fact('Reminder, 1 week before', shortDate(v.noticeBy && addDays(v.noticeBy, -7)))}
      ${fact('Notice due by', shortDate(v.noticeBy))}${fact('Renewal', shortDate(v.renewal))}</dl></section>
    <section class="panel"><h2>Renewal summary</h2><dl class="facts">
      ${fact('First response', Object.entries(s.levels).filter(([, n]) => n).map(([level, n]) => `${n} ${level}`).join(', ') || 'No data yet')}
      ${fact('Contract SLA', esc(v.sla || '—'))}${fact('Critical tickets', s.critical)}
      ${fact('Ticket rating', s.stars === null ? 'No ratings yet' : `${s.stars} of 5 stars`)}
      ${fact('Feedback survey', s.survey ? `${plural(s.survey.n, 'answer')}, suggests ${s.survey.suggested.toLowerCase()}` : 'No answers yet')}
      ${fact('Meetings held', s.meetings)}${fact('Cost', esc(v.fees || '—'))}</dl>
      <h3>Comments</h3>${list([...s.comments, ...(s.survey?.why || [])].map(esc), 'No comments yet.')}
      <p class="muted">First response uses calendar days (Good up to 3, Watch up to 5, Low up to 10). Compare it with the contract SLA yourself.</p></section>
    <section class="panel"><h2>If we stop using them</h2>
      <h3>What we use them for</h3>${list(v.products.map((p) => `<b>${esc(p[0])}</b>: ${esc(p[2])}${p[3] ? ` (${esc(p[3])})` : ''}`), 'No products.')}
      <h3>Still pending</h3>${list(s.pending.map((t) => `${t.code}: ${esc(t.title)}`), 'No pending tickets.')}</section>`;
}
