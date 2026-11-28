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

test('Admin endpoints protect password_hash and separate technical admin from academic approvals', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'sys.admin', password: 'Admin@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const users = await api('/api/admin/users', { headers });
  assert.equal(users.status, 200);
  assert.ok(users.data.users.length >= 10);
  assert.equal(users.data.users[0].password_hash, undefined);

  // Admin cannot make academic approvals or view restricted SA records
  const academicApproval = await api('/api/admin/academic-approvals', { method: 'POST', headers });
  assert.equal(academicApproval.status, 403);

  const registrarAttempt = await api('/api/registrar/approvals', { headers });
  assert.equal(registrarAttempt.status, 403);

  const saAttempt = await api('/api/student-affairs/records', { headers });
  assert.equal(saAttempt.status, 403);
});

test('Admin configuration changes require audit reason and version clearance templates', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'sys.admin', password: 'Admin@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const missingReason = await api('/api/admin/clearance-templates/1', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ isMandatory: true })
  });
  assert.equal(missingReason.status, 400);

  const updated = await api('/api/admin/clearance-templates/1', {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ isMandatory: true, reason: 'Confirmed library mandatory rule' })
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.data.template.version, 2);
});

test('Admin import preview validates rows before commit', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'sys.admin', password: 'Admin@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const preview = await api('/api/admin/import/preview', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      rows: [
        { username: 'advisor.new', email: 'advisor.new@eu.edu.et', role: 'advisor', department: 'Computer Science' },
        { username: 'bad.user', email: 'not-an-email', role: 'invalid_role' }
      ]
    })
  });
  assert.equal(preview.status, 200);
  assert.equal(preview.data.validRows.length, 1);
  assert.equal(preview.data.invalidRows.length, 1);

  const commit = await api('/api/admin/import/commit', {
    method: 'POST',
    headers,
    body: JSON.stringify({ validRows: preview.data.validRows, reason: 'Approved CS advisor onboarding' })
  });
  assert.equal(commit.status, 200);
  assert.equal(commit.data.committedCount, 1);
});

test.after(() => {
  server.close();
  closeDb();
});
