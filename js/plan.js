// Calendar, meetings, onboarding, renewal and survey rules. No screen code here.
const DAY = 86400000;
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toIso = (date) => date.toISOString().slice(0, 10);
export const addDays = (iso, days) => toIso(new Date(toDate(iso).getTime() + days * DAY));
export function addMonths(iso, months) {
  const d = toDate(iso);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, last));
  return toIso(target);
}
const daysBetween = (from, to) => Math.round((toDate(to) - toDate(from)) / DAY);

// Weeks start on Monday. Empty cells are ''.
export function monthGrid(month) {
  const first = toDate(`${month}-01`);
  const blanks = (first.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = [...Array(blanks).fill(''), ...Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  while (cells.length % 7) cells.push('');
  return cells;
}

export const EVENT_TYPES = ['Meeting', 'Renewal', 'Keys', 'Survey'];

export function calendarEvents(vendors, meetings) {
  const events = [];
  for (const v of vendors.filter((x) => !x.archived)) {
    const add = (type, title, date, key = title) => {
      if (date) events.push({ id: `${v.id}:${key}:${date}`, vendorId: v.id, type, title, date });
    };
    if (v.noticeBy) {
      add('Renewal', 'Notice reminder: 1 month left', addMonths(v.noticeBy, -1), 'month');
      add('Renewal', 'Notice reminder: 1 week left', addDays(v.noticeBy, -7), 'week');
    }
    add('Renewal', 'Notice deadline', v.noticeBy);
    add('Renewal', 'Renewal', v.renewal);
    add('Keys', 'Key rotation', v.keys.next);
    if (v.survey?.sentAt) add('Survey', 'Next feedback survey', addMonths(v.survey.sentAt, 6));
    for (const m of meetings.filter((x) => x.vendorId === v.id && x.date)) {
      events.push({ id: m.id, vendorId: v.id, type: 'Meeting', title: m.goLive ? 'Go Live meeting' : 'Meeting', date: m.date, meeting: m });
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date));
}

export function addNotify(notify, eventId, who) {
  const name = who.trim();
  if (!name) return 'Write a name or an email.';
  const list = notify[eventId] || [];
  if (list.some((x) => x.toLowerCase() === name.toLowerCase())) return 'That person is already included.';
  notify[eventId] = [...list, name];
  return '';
}

export function newMeeting(fields, meetings) {
  const next = Math.max(0, ...meetings.map((m) => Number(m.id.split('-')[1]))) + 1;
  const meeting = { id: `m-${next}`, date: '', time: '', slots: [], invitees: [], ...fields };
  meetings.push(meeting);
  return meeting;
}

export function pickSlot(meeting, index) {
  const slot = meeting.slots[index];
  if (!slot) return 'Choose one of the slots.';
  Object.assign(meeting, { date: slot.date, time: slot.time, slots: [] });
  return '';
}

export function suggestedAgenda(vendor, tickets, today) {
  const own = tickets.filter((t) => t.vendorId === vendor.id);
  const topics = own.filter((t) => !t.resolvedAt && !t.about).map((t) => `Pending ${t.code}: ${t.title}`);
  const byType = {};
  for (const t of own.filter((x) => daysBetween(x.createdAt, today) <= 90)) byType[t.type] = (byType[t.type] || 0) + 1;
  for (const [type, n] of Object.entries(byType)) if (n > 1) topics.push(`Repeated: ${n} "${type}" tickets in 90 days`);
  if (vendor.noticeBy && vendor.noticeBy >= today && daysBetween(today, vendor.noticeBy) <= 60) {
    topics.push(`Renewal: notice is due on ${vendor.noticeBy}`);
  }
  if (vendor.keys.next && daysBetween(today, vendor.keys.next) <= 30) topics.push(`Key rotation due on ${vendor.keys.next}`);
  return topics;
}

export function withoutMeeting(vendors, meetings, today) {
  const month = today.slice(0, 7);
  return vendors.filter((v) => !v.archived && !meetings.some((m) => m.vendorId === v.id && m.date.startsWith(month)));
}

export const STEPS = [
  ['NDA', 'NDA'],
  ['Documents and security', 'Security and compliance'],
  ['Contract', 'Contracts'],
  ['Integration and testing', 'Technical integration'],
  ['Go Live', 'Reports and guides'],
];
export const STEP_STATUSES = ['Not started', 'In progress', 'Done'];
export const newOnboarding = () => ({ steps: STEPS.map(() => ({ owner: '', date: '', status: 'Not started' })), todos: [] });
export const stepsDone = (vendor) => (vendor.onboarding?.steps || []).filter((s) => s.status === 'Done').length;

export function responseLevel(days) {
  if (days <= 3) return 'Good';
  if (days <= 5) return 'Watch';
  if (days <= 10) return 'Low';
  return 'Critical';
}

export function renewalSummary(vendor, tickets, meetings, today) {
  const own = tickets.filter((t) => t.vendorId === vendor.id);
  const levels = { Good: 0, Watch: 0, Low: 0, Critical: 0 };
  for (const t of own.filter((x) => !x.about)) {
    if (t.responseHours !== null) levels[responseLevel(t.responseHours / 24)] += 1;
    // Still unanswered after 3 days already counts against the vendor.
    else if (!t.resolvedAt && daysBetween(t.createdAt, today) > 3) levels[responseLevel(daysBetween(t.createdAt, today))] += 1;
  }
  const rated = own.filter((t) => t.rating);
  return {
    levels,
    critical: own.filter((t) => t.urgency === 'Critical').length,
    pending: own.filter((t) => !t.resolvedAt),
    stars: rated.length ? Math.round((rated.reduce((sum, t) => sum + t.rating.stars, 0) / rated.length) * 10) / 10 : null,
    comments: rated.map((t) => t.rating.comment).filter(Boolean),
    meetings: meetings.filter((m) => m.vendorId === vendor.id && m.date && m.date < today).length,
    survey: surveyResults(vendor.survey),
  };
}

export const QUESTIONS = [
  { text: 'How has your experience with this vendor been?', kind: 'scale' },
  { text: 'How well do they solve problems?', kind: 'scale' },
  { text: 'How fast and clear is their communication?', kind: 'scale' },
  { text: 'How much would your work be affected if they stopped working?', kind: 'scale', impact: true },
  { text: 'Should we keep using them?', kind: 'yesno' },
];

// Each round keeps its own copy of the questions, so later edits never change old results.
export function sendSurvey(vendor, to, questions, today) {
  if (!to.length) return 'Choose at least one person.';
  vendor.survey = { sentAt: today, to, questions: questions.map((q) => ({ ...q })), answers: [] };
  return '';
}

export const canAnswer = (survey, name) => Boolean(survey?.to.includes(name) && !survey.answers.some((a) => a.by === name));

export function answerSurvey(vendor, name, values, why) {
  const s = vendor.survey;
  if (!canAnswer(s, name)) return 'You have no survey to answer for this vendor.';
  const complete = s.questions.every((q, i) => (q.kind === 'yesno' ? ['Yes', 'No'].includes(values[i]) : values[i] >= 1 && values[i] <= 5));
  if (!complete) return 'Answer every question.';
  if (!why.trim()) return 'Say why we should or should not keep using them.';
  s.answers.push({ by: name, values, why: why.trim() });
  return '';
}

export function surveyResults(survey) {
  if (!survey?.answers.length) return null;
  const n = survey.answers.length;
  const rows = survey.questions.map((q, i) => ({
    ...q,
    value: q.kind === 'yesno'
      ? survey.answers.filter((a) => a.values[i] === 'Yes').length
      : Math.round((survey.answers.reduce((sum, a) => sum + a.values[i], 0) / n) * 10) / 10,
  }));
  const impact = rows.find((r) => r.impact);
  return { n, rows, why: survey.answers.map((a) => a.why), suggested: impact?.value >= 4 ? 'Critical' : 'Not critical' };
}
