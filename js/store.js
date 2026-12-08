// Keeps demo changes in this browser only. Nothing is sent anywhere.
import { vendors, tickets, meetings, notify, questions } from './data.js';
import { newOnboarding } from './plan.js';

const KEY = 'vendor-manager-demo-v1';
let role = 'requester';
export const REQUESTERS = ['Laura (Operations)', 'Diego (Engineering)', 'Carlos (Finance)', 'Ana (Legal)'];
let name = REQUESTERS[0];

// Who is using the demo right now.
export const actor = () => (role === 'manager' ? { manager: true, name: 'Vendor manager' } : { manager: false, name });

export const isManager = () => role === 'manager';
export const activeVendors = () => vendors.filter((v) => !v.archived);

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ role, name, vendors, tickets, meetings, notify, questions })); } catch { /* storage blocked: keep working in memory */ }
}

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!Array.isArray(saved?.vendors) || !Array.isArray(saved?.tickets)) return;
    const samples = new Map(tickets.map((t) => [t.code, t]));
    const sampleVendors = new Map(vendors.map((v) => [v.id, v]));
    vendors.splice(0, vendors.length, ...saved.vendors);
    // Vendors saved before onboarding and surveys existed.
    vendors.forEach((v) => {
      const sample = sampleVendors.get(v.id);
      const same = sample?.name === v.name;
      v.onboarding ||= same ? sample.onboarding : newOnboarding();
      if (same && !('survey' in v) && sample.survey) v.survey = sample.survey;
    });
    if (Array.isArray(saved.meetings)) meetings.splice(0, meetings.length, ...saved.meetings);
    if (Array.isArray(saved.questions)) questions.splice(0, questions.length, ...saved.questions);
    Object.assign(notify, saved.notify);
    tickets.splice(0, tickets.length, ...saved.tickets);
    role = saved.role === 'manager' ? 'manager' : 'requester';
    if (REQUESTERS.includes(saved.name)) name = saved.name;
    // Tickets saved by an earlier version of the demo get the sample conversation, if they are samples.
    tickets.forEach((t) => {
      if (t.messages) return;
      const sample = samples.get(t.code);
      const same = sample?.title === t.title;
      t.messages = same ? sample.messages : [];
      if (same && sample.rating) t.rating = sample.rating;
    });
  } catch { /* unreadable: keep the sample data */ }
}

export function setRole(next) {
  role = next;
  save();
}

export function setName(next) {
  name = next;
  save();
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  location.reload();
}
