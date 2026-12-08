// Ticket life cycle. Each action returns '' when done, or why it was not allowed.
import { STATUSES, toPoints } from './logic.js';

const [VENDOR, MANAGER, REQUESTER, DONE] = STATUSES;
const owns = (t, actor) => actor.name === t.requester;
export const canAct = (t, actor) => actor.manager || owns(t, actor);

const log = (t, type, by, text, at) => t.messages.push({ type, by, text, at });
const move = (t, status, today) => {
  if (t.status !== status) t.waitingSince = today;
  t.status = status;
};
const open = (t) => (t.resolvedAt ? 'This ticket is already resolved.' : '');
const waitingReply = (t) => t.messages.some((m) => m.type === 'proposed');

export function vendorReply(t, text, today, { automatic = false } = {}) {
  if (open(t)) return open(t);
  if (!text.trim()) return 'Write the reply first.';
  log(t, automatic ? 'auto' : 'vendor', 'Vendor', text.trim(), today);
  if (automatic) return '';
  if (t.responseHours === null) t.responseHours = Math.max(1, Math.round((new Date(today) - new Date(t.createdAt)) / 3600000));
  move(t, MANAGER, today);
  return '';
}

export function addNote(t, actor, text, today) {
  if (!text.trim()) return 'Write the note first.';
  log(t, 'note', actor.name, text.trim(), today);
  return '';
}

export function reply(t, actor, text, today) {
  if (open(t)) return open(t);
  if (!canAct(t, actor)) return 'Only the requester or the vendor manager can reply. You can add an internal note.';
  if (!text.trim()) return 'Write your message first.';
  // Questions about the vendor stay inside the company.
  if (actor.manager && !t.about) {
    log(t, 'sent', actor.name, text.trim(), today);
    move(t, VENDOR, today);
  } else if (actor.manager) {
    return 'This ticket is about the vendor: answer the requester instead.';
  } else {
    log(t, t.about ? 'question' : 'proposed', actor.name, text.trim(), today);
    move(t, MANAGER, today);
  }
  return '';
}

export function approveReply(t, actor, index, text, today) {
  const message = t.messages[index];
  if (!actor.manager) return 'Only the vendor manager can approve.';
  if (open(t) || message?.type !== 'proposed') return 'There is nothing to approve.';
  if (!text.trim()) return 'The reply is empty.';
  message.type = 'sent';
  message.text = text.trim();
  message.at = today;
  t.points.push(...toPoints(message.text).map((point) => ({ text: point, state: 'pending' })));
  move(t, VENDOR, today);
  return '';
}

export function rejectReply(t, actor, index) {
  if (!actor.manager) return 'Only the vendor manager can reject.';
  if (t.messages[index]?.type !== 'proposed') return 'There is nothing to reject.';
  t.messages[index].type = 'rejected';
  return '';
}

export function sendToRequester(t, actor, text, today) {
  if (!actor.manager) return 'Only the vendor manager can do this.';
  if (open(t)) return open(t);
  if (waitingReply(t)) return 'Approve or reject the waiting reply first.';
  if (t.about && !text.trim()) return 'Write your answer first.';
  log(t, 'to-requester', actor.name, text.trim() || `Please check the answer and tell us if you are OK to close ${t.code}.`, today);
  move(t, REQUESTER, today);
  return '';
}

export function close(t, actor, today, reason = '') {
  if (open(t)) return open(t);
  if (t.status !== REQUESTER) return 'It can be closed once it is waiting for the requester.';
  if (!canAct(t, actor)) return 'Only the requester can confirm.';
  const byManager = actor.manager && !owns(t, actor);
  if (byManager && !reason.trim()) return 'Say why you are closing it without the requester.';
  log(t, 'closed', actor.name, byManager ? `Closed without the requester: ${reason.trim()}` : 'Confirmed and closed.', today);
  move(t, DONE, today);
  t.resolvedAt = today;
  return '';
}

export function markPoint(t, actor, index, state) {
  if (open(t)) return open(t);
  if (!canAct(t, actor)) return 'Only the requester or the vendor manager can mark points.';
  t.points[index].state = state;
  return '';
}

export function rate(t, actor, stars, comment = '') {
  if (!t.resolvedAt) return 'Rate it once it is resolved.';
  if (!owns(t, actor)) return 'Only the requester can rate.';
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return 'Choose from 1 to 5 stars.';
  t.rating = { stars, comment: comment.trim(), shared: false };
  return '';
}

export function followUp(t) {
  const to = t.status === VENDOR ? 'the vendor' : t.status === REQUESTER ? t.requester : 'the vendor manager';
  return { hours: t.followUp || (t.status === VENDOR && t.urgency === 'Critical' ? 2 : 48), to };
}

export function followUpDraft(t) {
  const lines = t.points
    .map((p, i) => (p.state === 'answered' ? '' : `Point ${i + 1} (${p.state === 'partial' ? 'partly answered' : 'no answer yet'}): ${p.text}`))
    .filter(Boolean);
  return lines.length ? `About ${t.code}, these points are still open:\n${lines.join('\n')}` : '';
}
