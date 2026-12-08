// All companies, people and amounts here are fictional.
export const today = new Date().toLocaleDateString('en-CA');
const shift = (days) => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const vendors = [
  { id: 'acm', prefix: 'ACM', name: 'Acme Payments', whyChosen: 'Only option that covered card processing and fraud checks in one integration.',
    fees: 'USD 0.25 per transaction + USD 500 monthly platform fee.', renewal: shift(95), noticeBy: shift(35),
    sla: '99.9% uptime. Critical issues answered within 4 hours.', keys: { last: shift(-75), next: shift(15) },
    contacts: [['Main contact', 'Dana Ruiz', 'dana@acme.example'], ['Second level', 'Omar Lee', 'omar@acme.example'], ['Key account manager', 'Priya Shah', 'priya@acme.example'], ['KAM manager', 'Sam Ortiz', 'sam@acme.example'], ['Support', 'Support desk', 'support@acme.example']],
    products: [['Card processing', 'v3', 'Collect loan repayments', 'Client A, Client B'], ['Fraud screening', 'v1', 'Block risky payments', 'Client A']],
    documents: ['NDA', 'Master Services Agreement', 'Order form', 'Amendment 1', 'SOC 2 report', 'Security questionnaire (sent by us)'],
    guides: ['API reference v3', 'Sandbox setup', 'How to download the settlement report'] },
  { id: 'bet', prefix: 'BET', name: 'Beta Sign', whyChosen: 'Simple e-signature with the audit trail Legal asked for.',
    fees: 'USD 1.10 per signed envelope.', renewal: shift(200), noticeBy: shift(170), sla: '99.5% uptime. Replies within 1 business day.',
    keys: { last: shift(-20), next: shift(160) },
    contacts: [['Main contact', 'Lena Park', 'lena@beta.example'], ['Support', 'Help desk', 'help@beta.example']],
    products: [['E-signature', 'v2', 'Sign internal contracts', '']],
    documents: ['NDA', 'Order form', 'SOC 2 report'], guides: ['Embedding guide', 'How to export signed documents'] },
  { id: 'gam', prefix: 'GAM', name: 'Gamma Verify', whyChosen: 'Best coverage for identity documents in the countries we need.',
    fees: 'USD 0.80 per verification.', renewal: shift(45), noticeBy: shift(15), sla: '99.5% uptime.',
    keys: { last: shift(-10), next: shift(80) },
    contacts: [['Main contact', 'Noah Kim', 'noah@gamma.example']],
    products: [['Identity check', 'v4', 'Verify new borrowers', 'Client B']],
    documents: ['NDA', 'Master Services Agreement'], guides: ['API quickstart'] },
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

export const knowledge = [
  { vendorId: 'acm', question: 'When does the Acme contract expire?', keywords: ['acme', 'expire'], extra: ['contract', 'agreement'],
    answer: `The Acme Payments agreement renews on ${vendors[0].renewal}. Notice is due by ${vendors[0].noticeBy}.`,
    source: 'Master Services Agreement, section 9 (Term)', excerpt: 'The Agreement renews for one-year terms unless either party gives sixty days written notice.' },
  { vendorId: 'acm', question: 'What are the Acme fees?', keywords: ['acme', 'fee'], extra: ['monthly', 'cost', 'transaction'],
    answer: vendors[0].fees, source: 'Order form, Pricing table', excerpt: 'Platform fee: USD 500 per month. Processing: USD 0.25 per transaction.' },
  { vendorId: 'bet', question: 'How much does Beta charge?', keywords: ['beta', 'charge'], extra: ['envelope', 'fee'],
    answer: vendors[1].fees, source: 'Order form, Pricing', excerpt: 'Each completed envelope is billed at USD 1.10.' },
  { vendorId: 'acm', question: 'Where is the Acme integration documentation?', keywords: ['acme', 'documentation'], extra: ['integration', 'api'],
    answer: 'API reference v3 and the Sandbox setup guide are in the Acme record.', source: 'Email from Dana Ruiz: "Your integration documents"', excerpt: 'Attached are the API reference v3 and the sandbox setup steps.' },
];
