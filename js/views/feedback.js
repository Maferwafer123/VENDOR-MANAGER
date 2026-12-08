import { esc, plural, shortDate } from '../ui.js';
import { questions, today } from '../data.js';
import { actor, isManager, save, REQUESTERS } from '../store.js';
import { sendSurvey, canAnswer, answerSurvey, surveyResults, addMonths } from '../plan.js';

const tick = (name, value, text, type = 'checkbox', checked = false) =>
  `<label class="tick"><input type="${type}" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span>${esc(text)}</span></label>`;

const answerForm = (s) => `<form class="panel" id="answer" novalidate><h2>Your feedback</h2>
  ${s.questions.map((q, i) => `<fieldset class="q"><legend>${i + 1}. ${esc(q.text)}</legend>
    ${(q.kind === 'yesno' ? ['Yes', 'No'] : [1, 2, 3, 4, 5]).map((x) => tick(`q${i}`, String(x), String(x), 'radio')).join('')}</fieldset>`).join('')}
  <label for="why">Why?</label><textarea id="why"></textarea><p class="red" id="answer-error" aria-live="polite"></p><p><button class="primary">Send my answers</button></p></form>`;

function results(v) {
  const r = surveyResults(v.survey);
  if (!r) return '<p class="muted">No answers yet.</p>';
  return `<dl class="facts">${r.rows.map((q) => `<div><dt>${esc(q.text)}</dt><dd>${q.kind === 'yesno' ? `${q.value} of ${r.n} say yes` : `${q.value} of 5`}</dd></div>`).join('')}</dl>
    <h3>Why</h3><ul>${r.why.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <p>The survey suggests: <b>${r.suggested}</b></p>`;
}

export function feedbackTab(v) {
  const s = v.survey;
  return `${canAnswer(s, actor().name) ? answerForm(s) : ''}
    <section class="panel"><h2>Survey results</h2>
      ${s ? `<p class="muted">Sent ${shortDate(s.sentAt)} to ${plural(s.to.length, 'person').replace('persons', 'people')}. Next one: ${shortDate(addMonths(s.sentAt, 6))}.</p>${results(v)}` : '<p class="muted">No survey sent yet.</p>'}
      ${isManager() ? `<label>Vendor classification<select id="critical">${['Not classified', 'Critical', 'Not critical'].map((x) => `<option ${x === (v.criticality || 'Not classified') ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`
        : `<p>Classification: <b>${v.criticality || 'Not classified'}</b></p>`}</section>
    ${isManager() ? `<form class="panel" id="send" novalidate><h2>Send a survey</h2><p class="muted">Every 6 months. Sending a new one replaces the results above.</p>
      ${REQUESTERS.map((n) => tick('to', n, n)).join('')}
      <label for="emails">Other emails <span class="optional">(optional, separated by commas)</span></label><input id="emails">
      <details><summary>Edit the questions</summary>${questions.map((q, i) => `<label>Question ${i + 1}<textarea data-question="${i}">${esc(q.text)}</textarea></label>`).join('')}</details>
      <p class="red" id="send-error" aria-live="polite"></p><p><button class="primary">Send survey</button></p>
      <p class="muted">Demo: no email is sent. Switch to a requester you selected to answer it.</p></form>` : ''}`;
}

export function wireFeedback(root, v, redraw) {
  const done = () => { save(); redraw(); };
  root.querySelector('#critical')?.addEventListener('change', (e) => { v.criticality = e.target.value; done(); });
  root.querySelectorAll('[data-question]').forEach((el) => {
    el.onchange = () => { if (el.value.trim()) { questions[el.dataset.question].text = el.value.trim(); save(); } };
  });
  root.querySelector('#send')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const emails = root.querySelector('#emails').value.split(',').map((x) => x.trim()).filter(Boolean);
    const to = [...[...root.querySelectorAll('[name=to]:checked')].map((el) => el.value), ...emails];
    if (v.survey?.answers.length && !window.confirm('This replaces the current survey results. Continue?')) return;
    const error = sendSurvey(v, to, questions, today);
    if (error) root.querySelector('#send-error').textContent = error; else done();
  });
  root.querySelector('#answer')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const values = v.survey.questions.map((q, i) => {
      const x = root.querySelector(`[name=q${i}]:checked`)?.value;
      return q.kind === 'yesno' ? x : Number(x);
    });
    const error = answerSurvey(v, actor().name, values, root.querySelector('#why').value);
    if (error) root.querySelector('#answer-error').textContent = error; else done();
  });
}
