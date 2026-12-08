import { go } from '../app.js';
import { esc, plural, shortDate } from '../ui.js';
import { meetings } from '../data.js';
import { isManager, save } from '../store.js';
import { STEPS, STEP_STATUSES, stepsDone, newOnboarding } from '../plan.js';

const goLive = (v) => {
  const list = meetings.filter((m) => m.vendorId === v.id && m.goLive);
  return `<h3>Go Live to-dos</h3><ul class="todos">${v.onboarding.todos.map((t, i) => `<li><label class="tick"><input type="checkbox" data-todo="${i}" ${t.done ? 'checked' : ''} ${isManager() ? '' : 'disabled'}><span>${esc(t.text)}</span></label></li>`).join('') || '<li class="muted">No to-dos yet.</li>'}</ul>
    ${isManager() ? '<form class="row" id="add-todo"><input id="todo" aria-label="New to-do" placeholder="New to-do"><button class="secondary">Add</button></form>' : ''}
    <h3>Go Live meetings</h3>${list.map((m) => `<p>${m.date ? shortDate(m.date) : 'Time not picked yet'}: ${esc(m.topics.join(', '))}</p>`).join('') || '<p class="muted">None yet.</p>'}
    <p><button class="secondary" id="live-meeting">${isManager() ? 'Schedule' : 'Request'} a Go Live meeting</button></p>`;
};

export function onboardingTab(v) {
  v.onboarding ||= newOnboarding();
  return `<section class="panel"><h2>${stepsDone(v)} of ${plural(STEPS.length, 'step')} done</h2>
    <progress max="${STEPS.length}" value="${stepsDone(v)}" aria-label="Onboarding progress"></progress></section>
    ${STEPS.map(([name, category], i) => {
      const s = v.onboarding.steps[i];
      const docs = v.documents.filter((d) => d.category === category);
      return `<section class="panel ob ${s.status === 'Done' ? 'ob-done' : ''}"><h2>${i + 1}. ${name}</h2>
        ${isManager() ? `<div class="grid-form"><label>Owner<input data-step="${i}" data-k="owner" value="${esc(s.owner)}"></label>
          <label>Date<input type="date" data-step="${i}" data-k="date" value="${esc(s.date)}"></label>
          <label>Status<select data-step="${i}" data-k="status">${STEP_STATUSES.map((x) => `<option ${x === s.status ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>`
          : `<p><span class="chip">${s.status}</span> ${esc(s.owner || 'No owner yet')}, ${shortDate(s.date)}</p>`}
        <p class="muted">${category} documents: ${docs.length ? esc(docs.map((d) => d.name).join(', ')) : 'none yet'}</p>
        ${i === STEPS.length - 1 ? goLive(v) : ''}</section>`;
    }).join('')}
    <p class="muted">To add a document, use the Documents tab.</p>`;
}

export function wireOnboarding(root, v, redraw) {
  const done = () => { save(); redraw(); };
  root.querySelectorAll('[data-step]').forEach((el) => {
    el.onchange = () => {
      v.onboarding.steps[el.dataset.step][el.dataset.k] = el.value.trim();
      // Redraw only for the status, so typing in the other fields keeps the focus.
      if (el.dataset.k === 'status') done(); else save();
    };
  });
  root.querySelectorAll('[data-todo]').forEach((el) => { el.onchange = () => { v.onboarding.todos[el.dataset.todo].done = el.checked; done(); }; });
  root.querySelector('#add-todo')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = root.querySelector('#todo').value.trim();
    if (text) { v.onboarding.todos.push({ text, done: false }); done(); }
  });
  root.querySelector('#live-meeting').onclick = () => go('meeting', { vendorId: v.id, topics: 'Go Live', goLive: true });
}
