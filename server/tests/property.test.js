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

test('Property assets omit sensitive procurement info and block unauthorized roles', async () => {
  const stuLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  const stuAttempt = await api('/api/property/assets', {
    headers: { Authorization: `Bearer ${stuLogin.data.token}` }
  });
  assert.equal(stuAttempt.status, 403);

  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'prop.officer', password: 'Staff@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const assets = await api('/api/property/assets', { headers });
  assert.equal(assets.status, 200);
  assert.ok(assets.data.assets.length >= 2);
  assert.equal(assets.data.assets[0].unit_cost, undefined);
  assert.equal(assets.data.assets[0].procurement_vendor, undefined);
});

test('Property officer cannot approve clearance until assigned items are resolved', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'prop.officer', password: 'Staff@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const tasks = await api('/api/property/tasks?status=Pending', { headers });
  const unresolvedTask = tasks.data.tasks.find((t) => t.unresolved_count > 0);
  assert.ok(unresolvedTask);

  // Blocked while asset is Assigned
  const blocked = await api(`/api/property/tasks/${unresolvedTask.task_id}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved' })
  });
  assert.equal(blocked.status, 400);
  assert.match(blocked.data.error, /unresolved/i);

  // Verify return of asset AST-LAB-4401
  const detail = await api(`/api/property/tasks/${unresolvedTask.task_id}`, { headers });
  const assetId = detail.data.assets[0].id;

  const verified = await api(`/api/property/assets/${assetId}/verify`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ returnStatus: 'Returned', conditionNotes: 'Multimeter returned in good condition.' })
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.asset.return_status, 'Returned');

  // Now approve clearance task
  const approved = await api(`/api/property/tasks/${unresolvedTask.task_id}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved', notes: 'All lab equipment verified.' })
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.task.status, 'Approved');
});

test.after(() => {
  server.close();
  closeDb();
});
