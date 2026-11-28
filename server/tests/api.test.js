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

test('Student authentication and overview returns real DB metrics', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  assert.equal(login.status, 200);
  assert.ok(login.data.token);

  const overview = await api('/api/student/overview', {
    headers: { Authorization: `Bearer ${login.data.token}` }
  });
  assert.equal(overview.status, 200);
  assert.equal(overview.data.cards.academicStatus, 'Good Standing');
  assert.equal(overview.data.cards.registrationStatus, 'Draft');
  assert.equal(overview.data.cards.registeredCreditHours, 11);
  assert.equal(overview.data.cards.clearanceProgress.exists, false);
});

test('Server enforces RBAC: student cannot self-approve registration, clearance, or edit grades', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const regApprove = await api('/api/student/registration/approve', { method: 'POST', headers });
  assert.equal(regApprove.status, 403);

  const clrApprove = await api('/api/student/clearance/tasks/1/approve', { method: 'POST', headers });
  assert.equal(clrApprove.status, 403);

  const gradeEdit = await api('/api/student/academic-records/1', { method: 'PATCH', headers });
  assert.equal(gradeEdit.status, 403);
});

test('Academic Hold blocks registration start with clear reason', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'dawit.haile', password: 'Student@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const start = await api('/api/student/registration/start', { method: 'POST', headers });
  assert.equal(start.status, 403);
  assert.match(start.data.error, /Academic Hold/i);
});

test('Graduating student can download own registration slip and cannot download another student doc', async () => {
  const mekdes = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'mekdes.tadesse', password: 'Student@2026' })
  });
  const abebe = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });

  const docs = await api('/api/student/documents', {
    headers: { Authorization: `Bearer ${mekdes.data.token}` }
  });
  assert.equal(docs.status, 200);
  assert.equal(docs.data.documents.length, 1);

  const docId = docs.data.documents[0].id;
  const ownDownload = await api(`/api/student/documents/${docId}/download`, {
    headers: { Authorization: `Bearer ${mekdes.data.token}` }
  });
  assert.equal(ownDownload.status, 200);

  const otherDownload = await api(`/api/student/documents/${docId}/download`, {
    headers: { Authorization: `Bearer ${abebe.data.token}` }
  });
  assert.equal(otherDownload.status, 403);
});

test.after(() => {
  server.close();
  closeDb();
});
