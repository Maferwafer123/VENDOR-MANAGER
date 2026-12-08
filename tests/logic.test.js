import test from 'node:test';
import assert from 'node:assert/strict';
import {periodRange, pendingTickets, resolvedTickets, daysWaiting, vendorSummary,
  findAnswer, toPoints, nextTicketCode, validateMeetingRequest, upcomingDates, saveVendor, recipients, safeUrl} from '../js/logic.js';

const t = (o) => ({vendorId:'acm', urgency:'Low', status:'Pending vendor response',
  createdAt:'2026-11-01', waitingSince:'2026-11-08', resolvedAt:null, responseHours:null, ...o});
const week = {from:'2026-12-07', to:'2026-12-13'};

test('old pending tickets carry over', () =>
  assert.equal(pendingTickets([t({})], week).length, 1));
test('pending tickets are never hidden by a past period', () =>
  assert.equal(pendingTickets([t({createdAt:'2026-12-20'})], week).length, 1));
test('last day of period counts', () =>
  assert.equal(resolvedTickets([t({resolvedAt:'2026-12-13', status:'Resolved'})], week).length, 1));
test('reversed custom range is sorted', () =>
  assert.deepEqual(periodRange('custom','2026-12-08',{from:'2026-12-10',to:'2026-12-01'}),
    {from:'2026-12-01', to:'2026-12-10'}));
test('week starts on monday', () =>
  assert.deepEqual(periodRange('week','2026-12-08'), week));
test('month and year ranges', () => {
  assert.deepEqual(periodRange('month','2026-12-08'), {from:'2026-12-01', to:'2026-12-31'});
  assert.deepEqual(periodRange('year','2026-12-08'), {from:'2026-01-01', to:'2026-12-31'});
});
test('vendor without tickets has nulls', () => {
  const [row] = vendorSummary([{id:'x',name:'X'}], [], week, '2026-12-08');
  assert.equal(row.oldestWaitingDays, null);
  assert.equal(row.avgResponseHours, null);
});
test('days waiting', () => assert.equal(daysWaiting(t({}), '2026-12-08'), 30));
const kb = [{keywords:['acme','expire'], extra:['contract'], answer:'a', vendorId:'acm'}];
test('answers only with all keywords', () => {
  assert.equal(findAnswer('When does Acme expire?', kb).answer, 'a');
  assert.equal(findAnswer('What does Acme charge?', kb), null);
  assert.equal(findAnswer('   ', kb), null);
});
test('does not answer a different question', () =>
  assert.equal(findAnswer('When does the Acme NDA expire?', kb), null));
test('splits into points', () =>
  assert.deepEqual(toPoints('Is it down? Since when?'), ['Is it down?', 'Since when?']));
test('next code', () =>
  assert.equal(nextTicketCode({id:'acm',prefix:'ACM'}, [t({code:'ACM-0042'})]), 'ACM-0043'));
const ok = {topics:'Review outage', urgency:'Low', timezone:'America/Lima', notByEmail:true,
  slots:[{date:'2026-12-14',time:'10:00'},{date:'2026-12-15',time:'10:00'},{date:'2026-12-16',time:'10:00'}]};
test('valid meeting request', () => assert.deepEqual(validateMeetingRequest(ok, '2026-12-08'), []));
test('needs three different days', () =>
  assert.equal(validateMeetingRequest({...ok, slots: ok.slots.map(s => ({...s, date:'2026-12-14'}))}, '2026-12-08').length, 1));
test('needs topics', () => assert.equal(validateMeetingRequest({...ok, topics:'  '}, '2026-12-08').length, 1));
test('rejects past dates', () => assert.equal(validateMeetingRequest(ok, '2026-12-20').length, 1));
test('a longer word is not the keyword', () => {
  const fees = [{keywords:['acme','fee'], answer:'f'}];
  assert.equal(findAnswer('Acme feedback?', fees), null);
  assert.equal(findAnswer('What are the Acme fees?', fees).answer, 'f');
});

test('upcoming dates: only within the window, soonest first', () => {
  const v = [{id:'a', name:'A', noticeBy:'2026-12-20', renewal:'2027-06-01', keys:{next:'2026-12-08'}},
    {id:'b', name:'B', noticeBy:'2026-12-01', renewal:'2027-01-07', keys:{next:'2027-12-01'}}];
  assert.deepEqual(upcomingDates(v, '2026-12-08', 30).map((d) => [d.vendorId, d.kind, d.daysLeft]),
    [['a','Key rotation',0], ['a','Notice deadline',12], ['b','Renewal',30]]);
});

const contact = {name:'Mia Soto', email:'mia@delta.example', urgencies:['Critical']};
const form = {name:'Delta Cloud', contacts:[contact, {name:'', email:''}], products:[['Hosting','','Run the app',''], ['','','','']]};
test('vendor needs name, contact and product', () =>
  assert.equal(saveVendor({}, []).errors.length, 3));
test('new vendor drops empty rows and gets a unique prefix', () => {
  const { vendor, errors } = saveVendor(form, [{id:'del', name:'Delta Bank', prefix:'DEL'}]);
  assert.deepEqual(errors, []);
  assert.equal(vendor.prefix, 'DEL2');
  assert.equal(vendor.contacts.length, 1);
  assert.equal(vendor.products.length, 1);
});
test('half-filled contact and product are rejected', () =>
  assert.equal(saveVendor({...form, contacts:[{name:'Mia', email:'x', urgencies:[]}], products:[['Hosting','','','']]}, []).errors.length, 2));
test('editing keeps code, documents and archived state', () => {
  const old = {id:'del', prefix:'DEL', name:'Delta Cloud', documents:[{name:'NDA'}], archived:true, keys:{last:'2026-01-01', next:''}};
  const { vendor, errors } = saveVendor({...form, name:'Delta Cloud 2'}, [old], old);
  assert.deepEqual(errors, []);
  assert.deepEqual([vendor.prefix, vendor.documents.length, vendor.archived, vendor.keys.last], ['DEL', 1, true, '2026-01-01']);
});
test('duplicate name and late notice date are rejected', () =>
  assert.equal(saveVendor({...form, renewal:'2027-01-01', noticeBy:'2027-02-01'}, [{id:'x', name:'delta cloud', prefix:'DEL'}]).errors.length, 2));
test('recipients follow urgency, else the first contact', () => {
  const v = {contacts:[{name:'a', urgencies:[]}, {name:'b', urgencies:['Critical']}]};
  assert.deepEqual(recipients(v, 'Critical').map((c) => c.name), ['b']);
  assert.deepEqual(recipients(v, 'Low').map((c) => c.name), ['a']);
});
test('only web links are links', () => {
  assert.equal(safeUrl(' https://docs.example/a '), 'https://docs.example/a');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,x'), '');
});
