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

test('Department Head overview and students are strictly scoped to own department and omit sensitive fields', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'head.se', password: 'Staff@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const overview = await api('/api/department/overview', { headers });
  assert.equal(overview.status, 200);
  assert.equal(overview.data.department, 'Software Engineering');
  assert.equal(overview.data.cards.totalActiveStudents, 3);
  assert.equal(overview.data.cards.awaitingDepartmentAction, 1);

  const students = await api('/api/department/students', { headers });
  assert.equal(students.status, 200);
  assert.equal(students.data.students.length, 3);
  assert.equal(students.data.students[0].personal_email, undefined);
  assert.equal(students.data.students[0].emergency_contact_phone, undefined);
});

test('Department Head cannot access or modify another department offerings, approvals, or assignments', async () => {
  const seLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'head.se', password: 'Staff@2026' })
  });
  const seHeaders = { Authorization: `Bearer ${seLogin.data.token}` };

  // Section 7 is CS4011 (Computer Science)
  const modOffering = await api('/api/department/offerings/7', {
    method: 'PATCH',
    headers: seHeaders,
    body: JSON.stringify({ capacity: 60 })
  });
  assert.equal(modOffering.status, 403);

  // Student ID 2 is Mekdes (Computer Science)
  const crossAssign = await api('/api/department/assignments', {
    method: 'POST',
    headers: seHeaders,
    body: JSON.stringify({ studentId: 2, advisorUserId: 6 })
  });
  assert.equal(crossAssign.status, 403);

  // Students cannot access department endpoints
  const stuLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  const stuAttempt = await api('/api/department/overview', {
    headers: { Authorization: `Bearer ${stuLogin.data.token}` }
  });
  assert.equal(stuAttempt.status, 403);
});

test('Department Head can approve Advisor Recommended registration and verify department LAB clearance', async () => {
  const seLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'head.se', password: 'Staff@2026' })
  });
  const seHeaders = { Authorization: `Bearer ${seLogin.data.token}` };

  const approvals = await api('/api/department/approvals?status=Advisor%20Recommended', { headers: seHeaders });
  assert.equal(approvals.status, 200);
  assert.equal(approvals.data.approvals.length, 1);

  const regId = approvals.data.approvals[0].id;
  const approve = await api(`/api/department/approvals/${regId}/decide`, {
    method: 'POST',
    headers: seHeaders,
    body: JSON.stringify({ decision: 'approve', comment: 'Approved by SE Department.' })
  });
  assert.equal(approve.status, 200);
  assert.equal(approve.data.registration.status, 'Department Approved');
  assert.ok(approve.data.registration.dept_decided_by);
  assert.ok(approve.data.registration.dept_decided_at);

  // CS Department Head verifies Mekdes's LAB clearance task
  const csLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'head.cs', password: 'Staff@2026' })
  });
  const csHeaders = { Authorization: `Bearer ${csLogin.data.token}` };

  const clr = await api('/api/department/clearance', { headers: csHeaders });
  assert.equal(clr.status, 200);
  assert.equal(clr.data.clearanceCases.length, 2);

  const mekdesCase = clr.data.clearanceCases.find((c) => c.full_name === 'Mekdes Tadesse');
  assert.ok(mekdesCase);
  const taskId = mekdesCase.task_id;
  const verify = await api(`/api/department/clearance/tasks/${taskId}/verify`, {
    method: 'POST',
    headers: csHeaders,
    body: JSON.stringify({ decision: 'approve' })
  });
  assert.equal(verify.status, 200);
  assert.equal(verify.data.task.status, 'Approved');
});

test('Department CSV export contains only own department students', async () => {
  const seLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'head.se', password: 'Staff@2026' })
  });
  const res = await api('/api/department/reports/export', {
    headers: { Authorization: `Bearer ${seLogin.data.token}` }
  });
  assert.equal(res.status, 200);
  assert.match(res.data, /Abebe Bikila/);
  assert.doesNotMatch(res.data, /Mekdes Tadesse/);
  assert.doesNotMatch(res.data, /Dawit Haile/);
});

test.after(() => {
  server.close();
  closeDb();
});
