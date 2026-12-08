import { refresh } from '../app.js';
import { esc, icon, mark, urgency, plural, shortDate, dropdown, wireControls } from '../ui.js';
import { vendors, today } from '../data.js';
import { actor, save } from '../store.js';
import { daysWaiting, recipients, STATUSES } from '../logic.js';
import * as flow from '../workflow.js';

const SHORT = ['Vendor', 'Vendor manager', 'Requester', 'Resolved'];
const STATE = { answered: ['check', 'Answered'], partial: ['half', 'Partly answered'], pending: ['clock', 'No answer yet'] };
const LABEL = { sent: 'Sent to the vendor', vendor: 'Vendor replied', auto: 'Automatic receipt (not an answer)', note: 'Internal note',
  proposed: 'Waiting for approval, not sent', rejected: 'Not approved, not sent', 'to-requester': 'Sent to the requester',
  question: 'Question for the vendor manager', closed: 'Closed' };
const FREQUENCY = [['2', 'Every 2 hours'], ['24', 'Every day'], ['48', 'Every 2 days'], ['72', 'Every 3 days'], ['168', 'Every week']];

let changed = false;
let mode = 'note';

export function openDrawer(ticket) {
  const panel = document.getElementById('drawer');
  mode = 'note';
  draw(panel, ticket);
  panel.onclick = (e) => { if (e.target === panel) panel.close(); };
  panel.onclose = () => { if (changed) { changed = false; refresh(); } };
  panel.showModal();
}

const message = (m) => `<li class="msg ${m.type}"><p class="msg-head"><b>${esc(m.by)}</b><span>${LABEL[m.type]}</span><time>${shortDate(m.at)}</time></p><p>${esc(m.text)}</p></li>`;

// What the person looking at the ticket is expected to do now.
function nextStep(t, me, vendor) {
  if (t.resolvedAt) return rating(t, me);
  const waitingIndex = t.messages.findIndex((m) => m.type === 'proposed');
  if (me.manager && waitingIndex >= 0) {
    return `<section class="step"><h3>Approve this reply</h3><textarea id="approval" aria-label="Reply to approve">${esc(t.messages[waitingIndex].text)}</textarea>
      <div class="row"><button class="primary" data-do="approve" data-i="${waitingIndex}">Approve and send</button><button class="secondary" data-do="reject" data-i="${waitingIndex}">Reject</button></div></section>`;
  }
  const status = STATUSES.indexOf(t.status);
  if (status === 0) {
    return `<section class="step demo-step"><h3>Demo: play the vendor</h3><textarea id="vendor-text" aria-label="Vendor reply">Thanks, here is our answer.</textarea>
      <div class="row"><button class="secondary" data-do="vendor">Add vendor reply</button><button class="secondary" data-do="auto">Add automatic receipt</button></div></section>`;
  }
  if (status === 1 && me.manager) {
    return `<section class="step"><h3>Your review</h3><p class="muted">Mark each point, then send it to the requester${t.about ? ' with your answer' : ', or follow up with the vendor below'}.</p>
      <textarea id="to-requester" aria-label="Message to the requester" placeholder="${t.about ? 'Your answer' : 'Message to the requester (optional)'}"></textarea>
      <div class="row"><button class="primary" data-do="to-requester">Send to requester</button></div></section>`;
  }
  if (status === 2 && me.name === t.requester) {
    return `<section class="step"><h3>Are you OK with the answer?</h3><div class="row"><button class="primary" data-do="close">Yes, close the ticket</button>
      <button class="secondary" data-do="more">I have another question</button></div></section>`;
  }
  if (status === 2 && me.manager) {
    return `<section class="step"><h3>Waiting for ${esc(t.requester)}</h3><input id="reason" aria-label="Reason to close" placeholder="Reason to close without their answer">
      <div class="row"><button class="secondary" data-do="close">Close without requester</button></div></section>`;
  }
  return `<section class="step"><p>${status === 1 ? 'The vendor manager is reviewing it.' : `Waiting for ${esc(t.requester)}.`} You can add an internal note below.</p></section>`;
}

function rating(t, me) {
  const stars = (n) => `<span class="stars-read" aria-label="${n} of 5 stars">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</span>`;
  if (t.rating) {
    return `<section class="step"><h3>Rating</h3><p>${stars(t.rating.stars)}</p>${t.rating.comment ? `<p>${esc(t.rating.comment)}</p>` : ''}
      ${me.manager ? (t.rating.shared ? '<p class="muted">Shared with the vendor without names (demo: no email was sent).</p>'
        : '<button class="secondary" data-do="share">Share with vendor, without names</button>') : ''}</section>`;
  }
  if (me.name !== t.requester) return `<section class="step"><p>Resolved. Not rated by ${esc(t.requester)} yet.</p></section>`;
  return `<section class="step"><h3>How did the vendor do?</h3>
    <fieldset class="stars"><legend class="sr">Stars</legend>${[5, 4, 3, 2, 1].map((n) =>
      `<input type="radio" name="stars" id="star${n}" value="${n}"><label for="star${n}" title="${plural(n, 'star')}">★<span class="sr">${plural(n, 'star')}</span></label>`).join('')}</fieldset>
    <textarea id="comment" aria-label="Comment" placeholder="Comment (optional)"></textarea>
    <div class="row"><button class="primary" data-do="rate">Send rating</button></div></section>`;
}

function composer(t, me, vendor) {
  const canReply = !t.resolvedAt && flow.canAct(t, me) && !(me.manager && t.about);
  if (!canReply) mode = 'note';
  const reply = mode === 'reply';
  const draft = reply && me.manager ? flow.followUpDraft(t) : '';
  const hint = !reply ? 'Only your company sees this.'
    : t.about ? 'This goes to the vendor manager.'
      : me.manager ? `Goes to ${recipients(vendor, t.urgency).map((c) => c.name).join(', ')}.` : 'The vendor manager approves it before it is sent.';
  return `<section class="composer">
    <div class="filters"><button type="button" data-mode="note" aria-pressed="${!reply}">Internal note</button>
      ${canReply ? `<button type="button" data-mode="reply" aria-pressed="${reply}">${t.about ? 'Ask again' : 'Reply to vendor'}</button>` : ''}</div>
    <textarea id="compose" aria-label="Message">${esc(draft)}</textarea>
    <div class="row"><span class="muted grow">${esc(hint)}</span><button class="primary" data-do="compose">${!reply ? 'Add note' : me.manager ? 'Send to vendor' : 'Send for approval'}</button></div></section>`;
}

function draw(panel, t) {
  const me = actor();
  const vendor = vendors.find((v) => v.id === t.vendorId);
  const status = STATUSES.indexOf(t.status);
  const marker = flow.canAct(t, me) && !t.resolvedAt;
  const { hours, to } = flow.followUp(t);
  const frequency = FREQUENCY.find(([value]) => value === String(hours))[1];
  const wait = t.resolvedAt ? `Resolved ${shortDate(t.resolvedAt)}` : `${plural(daysWaiting(t, today), 'day')} waiting`;

  panel.innerHTML = `<div class="drawer-body"><div class="drawer-head">${mark(vendor)}<div class="grow"><span class="muted">${t.code}, ${esc(vendor.name)}</span><h2>${esc(t.title)}</h2></div>
      <button class="icon-button" id="close" aria-label="Close">${icon('close')}</button></div>
    <p class="meta">${urgency(t.urgency)}<span class="chip">${esc(t.type)}</span><span class="chip">${wait}</span><span class="chip">Asked by ${esc(t.requester)}</span></p>
    <ol class="chain" aria-label="Status">${STATUSES.map((s, i) => `<li class="${i < status || status === 3 ? 'past' : ''}${i === status ? ' now' : ''}" ${i === status ? 'aria-current="step"' : ''}>
      <span class="link">${i < status || status === 3 ? icon('check') : ''}</span>${SHORT[i]}</li>`).join('')}</ol>
    <p class="now-text">${t.status}</p>
    ${nextStep(t, me, vendor)}
    <p class="errors" id="flow-error" role="alert" hidden></p>
    <h3>Points</h3>
    <ul class="points">${t.points.map((p, i) => `<li class="${p.state}">${icon(STATE[p.state][0])}<span class="grow">${i + 1}. ${esc(p.text)}</span>
      ${marker ? `<select data-point="${i}" aria-label="State of point ${i + 1}">${Object.entries(STATE).map(([value, [, label]]) => `<option value="${value}" ${value === p.state ? 'selected' : ''}>${label}</option>`).join('')}</select>`
        : `<span class="state">${STATE[p.state][1]}</span>`}</li>`).join('')}</ul>
    <h3>Conversation</h3>
    <ol class="thread">${t.messages.map(message).join('') || '<li class="muted">No messages saved.</li>'}</ol>
    ${composer(t, me, vendor)}
    ${t.resolvedAt ? '' : `<h3>Follow-up</h3>
      ${me.manager ? `<div class="fields">${dropdown('frequency', 'Remind', FREQUENCY, String(hours))}</div>` : `<p>${frequency}</p>`}
      <p class="muted">Reminders go to ${esc(to)}. Demo: none are sent.</p>`}
    <p class="muted">Opened ${shortDate(t.createdAt)}.</p></div>`;

  const body = panel.querySelector('.drawer-body');
  const value = (id) => body.querySelector(`#${id}`)?.value || '';
  const done = (error) => {
    if (error) {
      const box = body.querySelector('#flow-error');
      box.textContent = error;
      box.hidden = false;
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return;
    }
    changed = true;
    save();
    const top = panel.scrollTop;
    draw(panel, t);
    panel.scrollTop = top;
  };

  const actions = {
    vendor: () => done(flow.vendorReply(t, value('vendor-text'), today)),
    auto: () => done(flow.vendorReply(t, 'We received your request.', today, { automatic: true })),
    approve: (b) => done(flow.approveReply(t, me, Number(b.dataset.i), value('approval'), today)),
    reject: (b) => done(flow.rejectReply(t, me, Number(b.dataset.i))),
    'to-requester': () => done(flow.sendToRequester(t, me, value('to-requester'), today)),
    close: () => done(flow.close(t, me, today, value('reason'))),
    more: () => { mode = 'reply'; draw(panel, t); panel.querySelector('#compose').focus(); },
    rate: () => done(flow.rate(t, me, Number(body.querySelector('[name=stars]:checked')?.value), value('comment'))),
    share: () => { t.rating.shared = true; done(''); },
    compose: () => {
      const error = mode === 'reply' ? flow.reply(t, me, value('compose'), today) : flow.addNote(t, me, value('compose'), today);
      if (!error) mode = 'note';
      done(error);
    },
  };

  body.querySelector('#close').onclick = () => panel.close();
  body.querySelectorAll('[data-do]').forEach((b) => { b.onclick = () => actions[b.dataset.do](b); });
  body.querySelectorAll('[data-mode]').forEach((b) => {
    b.onclick = () => { mode = b.dataset.mode; const top = panel.scrollTop; draw(panel, t); panel.scrollTop = top; };
  });
  body.querySelectorAll('[data-point]').forEach((el) => { el.onchange = () => done(flow.markPoint(t, me, Number(el.dataset.point), el.value)); });
  wireControls(body, (id, hoursChosen) => { t.followUp = Number(hoursChosen); setTimeout(() => done(''), 150); });
}
