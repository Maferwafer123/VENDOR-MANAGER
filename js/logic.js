import { newOnboarding } from './plan.js';

const DAY = 86400000;
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toIso = (date) => date.toISOString().slice(0, 10);

export const URGENCIES = ['Low', 'Medium', 'Critical'];
export const STATUSES = [
  'Pending vendor response',
  'Pending vendor manager review',
  'Pending requester review',
  'Resolved',
];

export function periodRange(period, today, custom = {}) {
  if (period === 'custom') {
    const [from, to] = [custom.from || today, custom.to || today].sort();
    return { from, to };
  }
  const d = toDate(today);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  if (period === 'week') {
    const monday = d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY;
    return { from: toIso(new Date(monday)), to: toIso(new Date(monday + 6 * DAY)) };
  }
  if (period === 'year') return { from: `${year}-01-01`, to: `${year}-12-31` };
  return {
    from: toIso(new Date(Date.UTC(year, month, 1))),
    to: toIso(new Date(Date.UTC(year, month + 1, 0))),
  };
}

const ofVendor = (vendorId) => (t) => !vendorId || t.vendorId === vendorId;

// Pending work is never hidden by the period filter.
export function pendingTickets(tickets, { vendorId } = {}) {
  return tickets.filter(ofVendor(vendorId)).filter((t) => !t.resolvedAt);
}

export function resolvedTickets(tickets, { vendorId, from, to }) {
  return tickets
    .filter(ofVendor(vendorId))
    .filter((t) => t.resolvedAt && t.resolvedAt >= from && t.resolvedAt <= to);
}

export function daysWaiting(ticket, today) {
  return Math.max(0, Math.round((toDate(today) - toDate(ticket.waitingSince)) / DAY));
}

export function vendorSummary(vendors, tickets, range, today) {
  return vendors.map(({ id, name }) => {
    const pending = pendingTickets(tickets, { vendorId: id });
    const answered = tickets.filter(
      (t) => t.vendorId === id && t.responseHours !== null &&
        t.createdAt >= range.from && t.createdAt <= range.to,
    );
    return {
      vendorId: id,
      name,
      pending: pending.length,
      criticalPending: pending.filter((t) => t.urgency === 'Critical').length,
      oldestWaitingDays: pending.length ? Math.max(...pending.map((t) => daysWaiting(t, today))) : null,
      avgResponseHours: answered.length
        ? Math.round(answered.reduce((sum, t) => sum + t.responseHours, 0) / answered.length)
        : null,
      resolved: resolvedTickets(tickets, { vendorId: id, ...range }).length,
    };
  });
}

const FILLER = new Set(('a an the is are was does do did when what which who how why where our we us ' +
  'of for to with in on at it its this that can could i you they their there s and or ' +
  'much will be has have get find me my please').split(' '));

// Whole words only (plus plural), so "feedback" never counts as "fee".
const same = (word, term) => word === term || word === `${term}s`;

// Answers only when every meaningful word of the question is covered by the entry.
export function findAnswer(question, knowledge) {
  const words = question.toLowerCase().match(/[a-z0-9]+/g) || [];
  const meaningful = words.filter((w) => !FILLER.has(w));
  if (!meaningful.length) return null;
  return knowledge.find((entry) => {
    const terms = [...entry.keywords, ...(entry.extra || [])];
    return entry.keywords.every((k) => meaningful.some((w) => same(w, k))) &&
      meaningful.every((w) => terms.some((k) => same(w, k)));
  }) || null;
}

export function toPoints(text) {
  return text.split(/\n+|(?<=[?.])\s+/).map((p) => p.trim()).filter(Boolean);
}

export function nextTicketCode(vendor, tickets) {
  const numbers = tickets
    .filter((t) => t.code?.startsWith(`${vendor.prefix}-`))
    .map((t) => Number(t.code.split('-')[1]));
  return `${vendor.prefix}-${String(Math.max(0, ...numbers) + 1).padStart(4, '0')}`;
}

export function validateMeetingRequest(form, today) {
  const errors = [];
  const slots = form.slots.filter((s) => s.date && s.time);
  if (!form.notByEmail) errors.push("Confirm that this can't be resolved by email.");
  if (!form.topics.trim()) errors.push('Tell us what you want to discuss.');
  if (!URGENCIES.includes(form.urgency)) errors.push('Choose an urgency level.');
  if (!form.timezone.trim()) errors.push('Add your time zone.');
  if (slots.length < 3 || slots.length > 5) errors.push('Offer between 3 and 5 time slots.');
  else if (new Set(slots.map((s) => s.date)).size < 3) errors.push('Use at least 3 different days.');
  if (today && slots.some((s) => s.date <= today)) errors.push('All slots must be on a future date.');
  return errors;
}

const DATE_KINDS = [['Notice deadline', (v) => v.noticeBy], ['Renewal', (v) => v.renewal], ['Key rotation', (v) => v.keys.next]];

export function upcomingDates(vendors, today, days = 60) {
  return vendors
    .flatMap((v) => DATE_KINDS.map(([kind, pick]) => ({
      vendorId: v.id, name: v.name, kind, date: pick(v),
      daysLeft: Math.round((toDate(pick(v)) - toDate(today)) / DAY),
    })))
    .filter((d) => d.daysLeft >= 0 && d.daysLeft <= days)
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

const EMAIL = /^\S+@\S+\.\S+$/;
const clean = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));

// Creates a vendor record, or updates `existing` keeping its code, documents and state.
export function saveVendor(fields, vendors, existing = null) {
  const f = (key) => (fields[key] || '').trim();
  const contacts = (fields.contacts || []).map(clean).filter((c) => c.name || c.email || c.phone);
  const products = (fields.products || []).map((p) => p.map((x) => x.trim())).filter((p) => p.some(Boolean));
  const errors = [];
  if (!f('name')) errors.push('Add the vendor name.');
  else if (vendors.some((v) => v.id !== existing?.id && v.name.toLowerCase() === f('name').toLowerCase())) errors.push('This vendor is already registered.');
  if (!contacts.length) errors.push('Add at least one contact.');
  else if (contacts.some((c) => !c.name || !EMAIL.test(c.email))) errors.push('Every contact needs a name and a valid email.');
  if (!products.length) errors.push('Add at least one product.');
  else if (products.some((p) => !p[0] || !p[2])) errors.push('Every product needs a name and a purpose.');
  if (f('noticeBy') && f('renewal') && f('noticeBy') > f('renewal')) errors.push('The notice date must be before the renewal date.');
  if (errors.length) return { errors, vendor: null };

  let prefix = existing?.prefix;
  if (!prefix) {
    const base = f('name').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'VEN';
    prefix = base;
    for (let n = 2; vendors.some((v) => v.prefix === prefix); n += 1) prefix = `${base}${n}`;
  }
  return {
    errors,
    vendor: {
      documents: [], archived: false, isNew: true, onboarding: newOnboarding(), ...existing,
      id: existing?.id || prefix.toLowerCase(), prefix,
      name: f('name'), whyChosen: f('whyChosen'), fees: f('fees'), sla: f('sla'),
      renewal: f('renewal'), noticeBy: f('noticeBy'), keys: { last: existing?.keys.last || '', next: f('nextKeys') },
      contacts: contacts.map((c) => ({ ...c, level: c.level || 'Contact' })), products,
    },
  };
}

// Contacts set up for this urgency; the first one if nobody is.
export function recipients(vendor, urgency) {
  const chosen = vendor.contacts.filter((c) => c.urgencies.includes(urgency));
  return chosen.length ? chosen : vendor.contacts.slice(0, 1);
}

export function safeUrl(text) {
  const url = (text || '').trim();
  return /^https?:\/\/\S+$/i.test(url) ? url : '';
}
