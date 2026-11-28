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

test('Restricted Student Affairs records block unrelated roles', async () => {
  const libLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'lib.officer', password: 'Staff@2026' })
  });
  const libAttempt = await api('/api/student-affairs/records', {
    headers: { Authorization: `Bearer ${libLogin.data.token}` }
  });
  assert.equal(libAttempt.status, 403);

  const stuLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'yonas.bekele', password: 'Student@2026' })
  });
  const stuAttempt = await api('/api/student-affairs/overview', {
    headers: { Authorization: `Bearer ${stuLogin.data.token}` }
  });
  assert.equal(stuAttempt.status, 403);
});

test('Confidential internal notes stay separate from student-visible messages', async () => {
  const saLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'sa.officer', password: 'Staff@2026' })
  });
  assert.equal(saLogin.status, 200);
  const headers = { Authorization: `Bearer ${saLogin.data.token}` };

  const tasks = await api('/api/student-affairs/tasks?status=Pending', { headers });
  const yonasTask = tasks.data.tasks.find((t) => t.student_id_number === 'ETS-1305/15');
  assert.ok(yonasTask);
  const taskId = yonasTask.task_id;

  const decided = await api(`/api/student-affairs/tasks/${taskId}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      decision: 'Query',
      studentMessage: 'Please return your Robotics Club key.',
      confidentialNotes: 'SECRET_INTERNAL_NOTE_123'
    })
  });
  assert.equal(decided.status, 200);
  assert.equal(decided.data.task.office_query, 'Please return your Robotics Club key.');

  // Verify student notification does NOT leak confidentialNotes
  const yonasLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'yonas.bekele', password: 'Student@2026' })
  });
  const notifs = await api('/api/notifications', {
    headers: { Authorization: `Bearer ${yonasLogin.data.token}` }
  });
  const combined = JSON.stringify(notifs.data.notifications);
  assert.match(combined, /Robotics Club key/);
  assert.doesNotMatch(combined, /SECRET_INTERNAL_NOTE_123/);

  // Verify authorized SA staff can see confidential note in restricted records
  const records = await api('/api/student-affairs/records', { headers });
  assert.ok(records.data.records.some((r) => r.confidential_notes === 'SECRET_INTERNAL_NOTE_123'));
});

test.after(() => {
  server.close();
  closeDb();
});
