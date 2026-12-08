// All companies, people and amounts here are fictional.
import { QUESTIONS } from './plan.js';
export const today = new Date().toLocaleDateString('en-CA');
const shift = (days) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

const person = (level, name, email, phone, urgencies, meetings = true, title = '') =>
  ({ level, name, title, email, phone, urgencies, meetings });
const doc = (category, name, direction = 'received', link = '') => ({ name, category, direction, link });
const ALL = ['Low', 'Medium', 'Critical'];

export const vendors = [
  { id: 'acm', prefix: 'ACM', name: 'Acme Payments', whyChosen: 'Only option that covered card processing and fraud checks in one integration.',
    fees: 'USD 0.25 per transaction + USD 500 monthly platform fee.', renewal: shift(95), noticeBy: shift(35),
    sla: '99.9% uptime. Critical issues answered within 4 hours.', keys: { last: shift(-75), next: shift(15) },
    contacts: [person('Main contact', 'Dana Ruiz', 'dana@acme.example', '+1 555 0101', ['Medium', 'Critical']),
      person('Second level', 'Omar Lee', 'omar@acme.example', '+1 555 0102', ['Critical']),
      person('Key account manager', 'Priya Shah', 'priya@acme.example', '+1 555 0103', ['Critical']),
      person('KAM manager', 'Sam Ortiz', 'sam@acme.example', '+1 555 0104', [], false),
      person('Support', 'Support desk', 'support@acme.example', '', ALL, false)],
    products: [['Card processing', 'v3', 'Collect loan repayments', 'Client A, Client B'], ['Fraud screening', 'v1', 'Block risky payments', 'Client A']],
    documents: [doc('NDA', 'NDA'), doc('Contracts', 'Master Services Agreement'), doc('Contracts', 'Order form'), doc('Contracts', 'Amendment 1'),
      doc('Security and compliance', 'SOC 2 report'), doc('Security and compliance', 'Security questionnaire', 'sent'),
      doc('Technical integration', 'API reference v3'), doc('Technical integration', 'Sandbox setup'), doc('Reports and guides', 'How to download the settlement report')] },
  { id: 'bet', prefix: 'BET', name: 'Beta Sign', whyChosen: 'Simple e-signature with the audit trail Legal asked for.',
    fees: 'USD 1.10 per signed envelope.', renewal: shift(200), noticeBy: shift(170), sla: '99.5% uptime. Replies within 1 business day.',
    keys: { last: shift(-20), next: shift(160) },
    contacts: [person('Main contact', 'Lena Park', 'lena@beta.example', '+1 555 0201', ['Medium', 'Critical']),
      person('Support', 'Help desk', 'help@beta.example', '', ALL, false)],
    products: [['E-signature', 'v2', 'Sign internal contracts', '']],
    documents: [doc('NDA', 'NDA'), doc('Contracts', 'Order form'), doc('Security and compliance', 'SOC 2 report'),
      doc('Technical integration', 'Embedding guide'), doc('Reports and guides', 'How to export signed documents')] },
  { id: 'gam', prefix: 'GAM', name: 'Gamma Verify', whyChosen: 'Best coverage for identity documents in the countries we need.',
    fees: 'USD 0.80 per verification.', renewal: shift(45), noticeBy: shift(15), sla: '99.5% uptime.',
    keys: { last: shift(-10), next: shift(80) },
    contacts: [person('Main contact', 'Noah Kim', 'noah@gamma.example', '+1 555 0301', ALL)],
    products: [['Identity check', 'v4', 'Verify new borrowers', 'Client B']],
    documents: [doc('NDA', 'NDA'), doc('Contracts', 'Master Services Agreement'), doc('Technical integration', 'API quickstart')] },
];

const ticket = (code, vendorId, title, type, urgency, status, requester, age, waiting, resolved, hours, states, more = []) => ({
  code, vendorId, title, type, urgency, status, requester,
  createdAt: shift(-age), waitingSince: shift(-waiting),
  resolvedAt: resolved === null ? null : shift(-resolved), responseHours: hours,
  points: states.map((state, i) => ({ text: i === 0 ? title : more[i - 1], state })),
});
const [V, M, R, DONE] = ['Pending vendor response', 'Pending vendor manager review', 'Pending requester review', 'Resolved'];

export const tickets = [
  ticket('ACM-0017', 'acm', 'CSV export is not available', 'Reporting', 'Low', V, 'Laura (Operations)', 34, 30, null, null, ['pending']),
  ticket('ACM-0042', 'acm', 'Card payments are failing', 'Outage', 'Critical', V, 'Laura (Operations)', 6, 5, null, 52, ['answered', 'partial', 'pending'],
    ['What is the root cause?', 'When will it be fully fixed?']),
  ticket('ACM-0051', 'acm', 'When is the next key rotation?', 'Security / keys', 'Medium', M, 'Diego (Engineering)', 3, 1, null, 20, ['answered', 'partial'], ['Will the old keys keep working during the change?']),
  ticket('ACM-0029', 'acm', 'Invoice includes an unknown fee', 'Billing', 'Medium', R, 'Carlos (Finance)', 12, 6, null, 40, ['answered']),
  ticket('ACM-0008', 'acm', 'Webhook retries are duplicated', 'Integration', 'Medium', DONE, 'Diego (Engineering)', 70, 60, 58, 30, ['answered']),
  ticket('BET-0012', 'bet', 'Signed copy not received', 'Other', 'Low', DONE, 'Ana (Legal)', 5, 3, 2, 9, ['answered']),
  ticket('BET-0015', 'bet', 'Add a second signer to the template', 'Integration', 'Low', R, 'Ana (Legal)', 4, 2, null, 11, ['answered']),
  ticket('BET-0009', 'bet', 'Envelope limit question', 'Contract', 'Low', DONE, 'Carlos (Finance)', 45, 40, 38, 7, ['answered']),
  ticket('GAM-0003', 'gam', 'Sandbox access for a new developer', 'Integration', 'Low', DONE, 'Diego (Engineering)', 25, 22, 21, 8, ['answered']),
];

// Sample conversations and ratings.
const REPLIES = {
  'ACM-0042': 'We confirm card payments are failing for some banks. We are still looking into the cause.',
  'ACM-0051': 'The next rotation is scheduled with your team. Old keys stay valid for a short overlap.',
  'ACM-0029': 'The extra line is the monthly platform fee from your order form.',
  'BET-0015': 'You can add a second signer from the template settings.',
};
const RATINGS = { 'ACM-0008': [3, 'Solved, but it took several reminders.'], 'BET-0012': [5, 'Quick and clear.'] };
for (const t of tickets) {
  const say = (type, by, text, at) => t.messages.push({ type, by, text, at });
  t.messages = [];
  say('sent', t.requester, t.points.map((p, i) => `${i + 1}. ${p.text}`).join('\n'), t.createdAt);
  if (REPLIES[t.code]) say('vendor', 'Vendor', REPLIES[t.code], t.status === V ? t.createdAt : t.waitingSince);
  if (t.code === 'ACM-0042') say('sent', 'Vendor manager', 'Point 2 is only partly answered and point 3 has no answer. Can you share a date?', t.waitingSince);
  if (t.status === R) say('to-requester', 'Vendor manager', `Please check the answer and tell us if you are OK to close ${t.code}.`, t.waitingSince);
  if (t.resolvedAt) say('closed', t.requester, 'Confirmed and closed.', t.resolvedAt);
  if (RATINGS[t.code]) t.rating = { stars: RATINGS[t.code][0], comment: RATINGS[t.code][1], shared: false };
}

const record = (id) => vendors.find((v) => v.id === id);

const step = (owner, offset, status) => ({ owner, date: offset === null ? '' : shift(offset), status });
const finished = (...offsets) => ({ steps: offsets.map((o) => step('Vendor manager', o, 'Done')), todos: [] });
record('acm').onboarding = finished(-420, -400, -380, -350, -330);
record('bet').onboarding = finished(-200, -190, -180, -170, -160);
record('gam').onboarding = { steps: [step('Ana (Legal)', -30, 'Done'), step('Vendor manager', -18, 'Done'), step('Ana (Legal)', -6, 'Done'),
  step('Diego (Engineering)', 9, 'In progress'), step('Laura (Operations)', 25, 'Not started')],
  todos: [{ text: 'Confirm the support contacts for launch day', done: false }, { text: 'Agree the rollback plan', done: false }] };
record('acm').survey = { sentAt: shift(-40), to: ['Laura (Operations)', 'Carlos (Finance)', 'Diego (Engineering)'],
  questions: QUESTIONS.map((q) => ({ ...q })), answers: [
    { by: 'Carlos (Finance)', values: [3, 3, 2, 5, 'Yes'], why: 'Hard to replace, but replies are slow.' },
    { by: 'Diego (Engineering)', values: [4, 3, 3, 4, 'Yes'], why: 'The integration is solid.' }] };

const meeting = (id, vendorId, offset, topics, invitees) =>
  ({ id, vendorId, date: shift(offset), time: '10:00', topics, invitees, slots: [], requester: 'Vendor manager' });
export const meetings = [
  meeting('m-1', 'acm', -40, ['Monthly review'], ['Dana Ruiz']),
  meeting('m-2', 'acm', 6, ['Card payments outage: root cause and fix date'], ['Dana Ruiz', 'Omar Lee']),
  meeting('m-3', 'bet', -20, ['Quarterly check-in'], ['Lena Park']),
];
// People added to a reminder, by calendar event.
export const notify = {};
export const questions = QUESTIONS.map((q) => ({ ...q }));

export const knowledge = [
  { vendorId: 'acm', question: 'When does the Acme contract expire?', keywords: ['acme', 'expire'], extra: ['contract', 'agreement'],
    get answer() { return `The Acme Payments agreement renews on ${record('acm').renewal || 'a date not on file'}. Notice is due by ${record('acm').noticeBy || 'a date not on file'}.`; },
    source: 'Master Services Agreement, section 9 (Term)', excerpt: 'The Agreement renews for one-year terms unless either party gives sixty days written notice.' },
  { vendorId: 'acm', question: 'What are the Acme fees?', keywords: ['acme', 'fee'], extra: ['monthly', 'cost', 'transaction'],
    get answer() { return record('acm').fees || 'The fees are not filled in.'; }, source: 'Order form, Pricing table', excerpt: 'Platform fee: USD 500 per month. Processing: USD 0.25 per transaction.' },
  { vendorId: 'bet', question: 'How much does Beta charge?', keywords: ['beta', 'charge'], extra: ['envelope', 'fee'],
    get answer() { return record('bet').fees || 'The fees are not filled in.'; }, source: 'Order form, Pricing', excerpt: 'Each completed envelope is billed at USD 1.10.' },
  { vendorId: 'acm', question: 'Where is the Acme integration documentation?', keywords: ['acme', 'documentation'], extra: ['integration', 'api'],
    answer: 'API reference v3 and the Sandbox setup guide are in the Acme record.', source: 'Email from Dana Ruiz: "Your integration documents"', excerpt: 'Attached are the API reference v3 and the sandbox setup steps.' },
];
