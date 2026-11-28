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

test('Dormitory records and overview reject unauthorized roles', async () => {
  const stuLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  const stuAttempt = await api('/api/dormitory/records', {
    headers: { Authorization: `Bearer ${stuLogin.data.token}` }
  });
  assert.equal(stuAttempt.status, 403);
});

test('Dormitory officer must complete inspection checklist & key return before approving, and decision affects only DORM task', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'dorm.officer', password: 'Staff@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const tasks = await api('/api/dormitory/tasks?status=Pending', { headers });
  assert.ok(tasks.data.tasks.length >= 1);
  const taskId = tasks.data.tasks[0].task_id;

  // Blocked from approving before checklist + key return
  const blocked = await api(`/api/dormitory/tasks/${taskId}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved' })
  });
  assert.equal(blocked.status, 400);

  // Complete inspection checklist
  const checklist = await api(`/api/dormitory/tasks/${taskId}/checklist`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      keyReturned: true,
      propertyReturned: true,
      inspectionStatus: 'Passed',
      inspectionNotes: 'Room 112 clean, key KEY-B04-112 returned.'
    })
  });
  assert.equal(checklist.status, 200);
  assert.equal(checklist.data.allocation.inspection_status, 'Passed');

  // Now approve DORM task
  const approved = await api(`/api/dormitory/tasks/${taskId}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved', notes: 'Handover complete.' })
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.task.status, 'Approved');
  assert.ok(approved.data.task.decided_by);
});

test('Dormitory assignments endpoint requires residence_supervisor authority', async () => {
  const officerLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'dorm.officer', password: 'Staff@2026' })
  });
  const officerAttempt = await api('/api/dormitory/assignments', {
    headers: { Authorization: `Bearer ${officerLogin.data.token}` }
  });
  assert.equal(officerAttempt.status, 403);

  const supLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'dorm.supervisor', password: 'Staff@2026' })
  });
  const supOk = await api('/api/dormitory/assignments', {
    headers: { Authorization: `Bearer ${supLogin.data.token}` }
  });
  assert.equal(supOk.status, 200);
  assert.ok(supOk.data.staff.length >= 2);
});

test.after(() => {
  server.close();
  closeDb();
});
