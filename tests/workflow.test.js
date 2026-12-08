import test from 'node:test';
import assert from 'node:assert/strict';
import * as w from '../js/workflow.js';
import { STATUSES } from '../js/logic.js';

const [VENDOR, MANAGER, REQUESTER, DONE] = STATUSES;
const boss = { manager: true, name: 'Vendor manager' };
const laura = { manager: false, name: 'Laura' };
const diego = { manager: false, name: 'Diego' };
const day = '2026-12-08';
const ticket = (o) => ({ code: 'ACM-0001', status: VENDOR, requester: 'Laura', urgency: 'Low', createdAt: '2026-12-05',
  waitingSince: '2026-12-05', resolvedAt: null, responseHours: null, messages: [], points: [{ text: 'Is it down?', state: 'pending' }], ...o });

test('automatic receipt does not move the ticket', () => {
  const t = ticket();
  w.vendorReply(t, 'We got your request', day, { automatic: true });
  assert.deepEqual([t.status, t.responseHours, t.messages.length], [VENDOR, null, 1]);
});
test('a real reply goes to the manager and records response time', () => {
  const t = ticket();
  assert.equal(w.vendorReply(t, 'Fixed', day), '');
  assert.deepEqual([t.status, t.responseHours, t.waitingSince], [MANAGER, 72, day]);
});
test('note never changes status', () => {
  const t = ticket();
  assert.equal(w.addNote(t, diego, 'Seen too', day), '');
  assert.deepEqual([t.status, t.messages[0].type], [VENDOR, 'note']);
});
test('only the owner or the manager can mark points', () => {
  const t = ticket();
  assert.notEqual(w.markPoint(t, diego, 0, 'answered'), '');
  assert.equal(w.markPoint(t, laura, 0, 'partial'), '');
  assert.equal(w.markPoint(t, boss, 0, 'answered'), '');
});
test('requester reply waits for approval and then adds points', () => {
  const t = ticket({ status: REQUESTER });
  assert.notEqual(w.reply(t, diego, 'Me too?', day), '');
  assert.equal(w.reply(t, laura, 'Why did it happen? Since when?', day), '');
  assert.deepEqual([t.status, t.messages[0].type, t.points.length], [MANAGER, 'proposed', 1]);
  assert.notEqual(w.sendToRequester(t, boss, '', day), '');
  assert.equal(w.approveReply(t, boss, 0, t.messages[0].text, day), '');
  assert.deepEqual([t.status, t.messages[0].type, t.points.length], [VENDOR, 'sent', 3]);
});
test('manager reply is sent directly and requester cannot approve', () => {
  const t = ticket({ status: MANAGER });
  w.reply(t, boss, 'Please answer point 1', day);
  assert.deepEqual([t.status, t.messages[0].type, t.points.length], [VENDOR, 'sent', 1]);
  const u = ticket({ status: MANAGER, messages: [{ type: 'proposed', by: 'Laura', text: 'x' }] });
  assert.notEqual(w.approveReply(u, laura, 0, 'x', day), '');
  assert.equal(w.rejectReply(u, boss, 0), '');
  assert.equal(u.messages[0].type, 'rejected');
});
test('closing: requester confirms, manager needs a reason', () => {
  assert.notEqual(w.close(ticket({ status: VENDOR }), laura, day), '');
  assert.notEqual(w.close(ticket({ status: REQUESTER }), diego, day), '');
  assert.notEqual(w.close(ticket({ status: REQUESTER }), boss, day, '  '), '');
  const t = ticket({ status: REQUESTER });
  assert.equal(w.close(t, boss, day, 'No answer'), '');
  assert.deepEqual([t.status, t.resolvedAt], [DONE, day]);
});
test('rating only by the requester, 1 to 5, once resolved', () => {
  const done = ticket({ status: DONE, resolvedAt: day });
  assert.notEqual(w.rate(ticket(), laura, 4), '');
  assert.notEqual(w.rate(done, boss, 4), '');
  assert.notEqual(w.rate(done, laura, 6), '');
  assert.equal(w.rate(done, laura, 4, 'Good'), '');
  assert.deepEqual(done.rating, { stars: 4, comment: 'Good', shared: false });
});
test('follow-up defaults and override', () => {
  assert.deepEqual(w.followUp(ticket({ urgency: 'Critical' })), { hours: 2, to: 'the vendor' });
  assert.deepEqual(w.followUp(ticket({ status: REQUESTER, urgency: 'Critical' })), { hours: 48, to: 'Laura' });
  assert.equal(w.followUp(ticket({ followUp: 24 })).hours, 24);
});
test('follow-up draft keeps point numbers and skips answered ones', () => {
  const t = ticket({ points: [{ text: 'A', state: 'answered' }, { text: 'B', state: 'partial' }, { text: 'C', state: 'pending' }] });
  assert.equal(w.followUpDraft(t), 'About ACM-0001, these points are still open:\nPoint 2 (partly answered): B\nPoint 3 (no answer yet): C');
});
