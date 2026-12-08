import test from 'node:test';
import assert from 'node:assert/strict';
import { monthGrid, addMonths, calendarEvents, addNotify, renewalSummary, sendSurvey, answerSurvey, surveyResults, QUESTIONS } from '../js/plan.js';
import { vendors, tickets, meetings, today } from '../js/data.js';

test('month grid starts on monday and month math clamps', () => {
  assert.equal(monthGrid('2026-12')[1], '2026-12-01');
  assert.equal(monthGrid('2026-12').length % 7, 0);
  assert.equal(addMonths('2026-03-31', -1), '2026-02-28');
});
test('calendar has both notice reminders and skips archived vendors', () => {
  const events = calendarEvents(vendors, meetings);
  assert.equal(events.filter((e) => e.vendorId === 'acm' && e.title.startsWith('Notice reminder')).length, 2);
  assert.equal(calendarEvents([{ ...vendors[0], archived: true }], meetings).length, 0);
});
test('notify rejects blanks and repeats', () => {
  const notify = {};
  assert.equal(addNotify(notify, 'x', 'Ana'), '');
  assert.ok(addNotify(notify, 'x', 'ana'));
  assert.ok(addNotify(notify, 'x', ' '));
});
test('old unanswered ticket counts against the vendor', () =>
  assert.equal(renewalSummary(vendors[0], tickets, meetings, today).levels.Critical, 1));
test('only invited people answer, once, and impact drives the suggestion', () => {
  const v = {};
  sendSurvey(v, ['Ana'], QUESTIONS, today);
  assert.ok(answerSurvey(v, 'Bob', [5, 5, 5, 5, 'Yes'], 'x'));
  assert.equal(answerSurvey(v, 'Ana', [3, 3, 3, 5, 'No'], 'slow'), '');
  assert.ok(answerSurvey(v, 'Ana', [3, 3, 3, 5, 'No'], 'again'));
  assert.equal(surveyResults(v.survey).suggested, 'Critical');
});
