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

test('Library overview returns LIB tasks only and omits non-library student data', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'lib.officer', password: 'Staff@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const overview = await api('/api/library/overview', { headers });
  assert.equal(overview.status, 200);
  assert.ok(overview.data.cards.pendingVerification >= 1);
  assert.ok(overview.data.cards.studentsWithOutstandingItems >= 1);
  assert.equal(overview.data.taskQueue[0].cgpa, undefined);
  assert.equal(overview.data.taskQueue[0].personal_email, undefined);
});

test('Library officer cannot clear student with Outstanding obligation until settled', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'lib.officer', password: 'Staff@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const tasks = await api('/api/library/tasks?status=Pending', { headers });
  const pendingTask = tasks.data.tasks.find((t) => t.outstanding_count > 0);
  assert.ok(pendingTask);

  // Blocked from marking Approved while obligation is Outstanding
  const blocked = await api(`/api/library/tasks/${pendingTask.task_id}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved' })
  });
  assert.equal(blocked.status, 400);
  assert.match(blocked.data.error, /Outstanding/i);

  // Settle obligation
  const obs = await api('/api/library/obligations?status=Outstanding', { headers });
  const obId = obs.data.obligations[0].id;
  const settled = await api(`/api/library/obligations/${obId}/settle`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ resolution: 'Returned' })
  });
  assert.equal(settled.status, 200);

  // Now officer can mark Approved
  const approved = await api(`/api/library/tasks/${pendingTask.task_id}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved', notes: 'Book returned and verified.' })
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.task.status, 'Approved');
  assert.ok(approved.data.task.decided_by);
  assert.ok(approved.data.task.decided_at);
});

test('Supervisor-only endpoints block library_officer and allow library_supervisor', async () => {
  const officerLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'lib.officer', password: 'Staff@2026' })
  });
  const officerHeaders = { Authorization: `Bearer ${officerLogin.data.token}` };

  const officerAssign = await api('/api/library/assignments', { headers: officerHeaders });
  assert.equal(officerAssign.status, 403);

  const supLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'lib.supervisor', password: 'Staff@2026' })
  });
  const supHeaders = { Authorization: `Bearer ${supLogin.data.token}` };

  const supAssign = await api('/api/library/assignments', { headers: supHeaders });
  assert.equal(supAssign.status, 200);
  assert.ok(supAssign.data.staff.length >= 2);
});

test.after(() => {
  server.close();
  closeDb();
});
