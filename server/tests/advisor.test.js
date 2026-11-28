import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

process.env.DB_PATH = ':memory:';

const { createApp } = await import('../src/index.js');
const { closeDb } = await import('../src/db/connection.js');

const app = createApp();
const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, data: json };
}

test('Advisor overview returns only assigned advisees and real counts', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'advisor.selam', password: 'Staff@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const overview = await api('/api/advisor/overview', { headers });
  assert.equal(overview.status, 200);
  assert.equal(overview.data.cards.assignedAdvisees, 3);
  assert.equal(overview.data.cards.pendingCourseApprovals, 1);
  assert.equal(overview.data.pendingQueue[0].full_name, 'Hana Girma');
});

test('Advisor scope: cannot access unassigned student snapshot or add notes for them', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'advisor.selam', password: 'Staff@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  // Student ID 3 is Dawit Haile, assigned to advisor.bereket
  const snap = await api('/api/advisor/advisees/3/snapshot', { headers });
  assert.equal(snap.status, 403);

  const note = await api('/api/advisor/notes', {
    method: 'POST',
    headers,
    body: JSON.stringify({ studentId: 3, content: 'Unauthorized note' })
  });
  assert.equal(note.status, 403);
});

test('Students are blocked from advisor endpoints and advising notes', async () => {
  const studentLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  const headers = { Authorization: `Bearer ${studentLogin.data.token}` };

  const overview = await api('/api/advisor/overview', { headers });
  assert.equal(overview.status, 403);

  const notes = await api('/api/advisor/notes', { headers });
  assert.equal(notes.status, 403);
});

test('Advisor decision records advisor, timestamp, outcome, and distinguishes recommendation from registrar approval', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'advisor.selam', password: 'Staff@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const approvals = await api('/api/advisor/approvals?status=Awaiting%20Approval', { headers });
  assert.equal(approvals.status, 200);
  const regId = approvals.data.approvals[0].id;

  // Returning without a reason is rejected with 400
  const badReturn = await api(`/api/advisor/approvals/${regId}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'return', comment: '' })
  });
  assert.equal(badReturn.status, 400);

  // Recommending sets Advisor Recommended (not Approved)
  const recommend = await api(`/api/advisor/approvals/${regId}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'recommend', comment: 'Prerequisites verified.' })
  });
  assert.equal(recommend.status, 200);
  assert.equal(recommend.data.registration.status, 'Advisor Recommended');
  assert.equal(recommend.data.registration.advisor_decision, 'Recommended');
  assert.ok(recommend.data.registration.advisor_decided_by);
  assert.ok(recommend.data.registration.advisor_decided_at);
});

test('Advisor advisees, history, and reports endpoints respect assigned scope', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'advisor.selam', password: 'Staff@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const advisees = await api('/api/advisor/advisees?search=Abebe', { headers });
  assert.equal(advisees.status, 200);
  assert.equal(advisees.data.advisees.length, 1);
  assert.equal(advisees.data.advisees[0].student_id_number, 'ETS-1042/15');

  const history = await api('/api/advisor/history', { headers });
  assert.equal(history.status, 200);
  assert.ok(history.data.history.length >= 2);

  const reports = await api('/api/advisor/reports', { headers });
  assert.equal(reports.status, 200);
  assert.ok(reports.data.byProgram.length >= 1);
});

test.after(() => {
  server.close();
  closeDb();
});
