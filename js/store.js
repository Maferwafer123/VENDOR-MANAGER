// Keeps demo changes in this browser only. Nothing is sent anywhere.
import { vendors, tickets } from './data.js';

const KEY = 'vendor-manager-demo-v1';
let role = 'requester';

export const isManager = () => role === 'manager';
export const activeVendors = () => vendors.filter((v) => !v.archived);

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ role, vendors, tickets })); } catch { /* storage blocked: keep working in memory */ }
}

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (!Array.isArray(saved?.vendors) || !Array.isArray(saved?.tickets)) return;
    vendors.splice(0, vendors.length, ...saved.vendors);
    tickets.splice(0, tickets.length, ...saved.tickets);
    role = saved.role === 'manager' ? 'manager' : 'requester';
  } catch { /* unreadable: keep the sample data */ }
}

export function setRole(next) {
  role = next;
  save();
}

export function reset() {
  try { localStorage.removeItem(KEY); } catch { /* nothing stored */ }
  location.reload();
}
