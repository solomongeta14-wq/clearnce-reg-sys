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

test('Registrar Officer cannot perform final-certification or silent grade/audit tampering', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'registrar.kifle', password: 'Staff@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const overview = await api('/api/registrar/overview', { headers });
  assert.equal(overview.status, 200);
  assert.ok(overview.data.cards.totalActiveStudents >= 6);

  // Ordinary officer blocked from manager-only final certification & manual override
  const certifyAttempt = await api('/api/registrar/clearance/1/certify', { method: 'POST', headers });
  assert.equal(certifyAttempt.status, 403);

  const overrideAttempt = await api('/api/registrar/approvals/1/manual-override', {
    method: 'POST',
    headers,
    body: JSON.stringify({ reason: 'Test override' })
  });
  assert.equal(overrideAttempt.status, 403);

  // Blocked from silent grade edits or audit deletion
  const gradeEdit = await api('/api/registrar/academic-records/1', { method: 'PATCH', headers });
  assert.equal(gradeEdit.status, 403);

  const auditDel = await api('/api/registrar/audit', { method: 'DELETE', headers });
  assert.equal(auditDel.status, 403);
});

test('Registrar Manager cannot certify incomplete clearance, but can certify complete clearance', async () => {
  const mgrLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'registrar.manager', password: 'Staff@2026' })
  });
  assert.equal(mgrLogin.status, 200);
  const headers = { Authorization: `Bearer ${mgrLogin.data.token}` };

  const clrList = await api('/api/registrar/clearance', { headers });
  assert.equal(clrList.status, 200);

  const incompleteCase = clrList.data.clearanceCases.find((c) => !c.readyForFinalCertification);
  const readyCase = clrList.data.clearanceCases.find((c) => c.readyForFinalCertification);
  assert.ok(incompleteCase);
  assert.ok(readyCase);

  const blocked = await api(`/api/registrar/clearance/${incompleteCase.id}/certify`, {
    method: 'POST',
    headers
  });
  assert.equal(blocked.status, 400);
  assert.match(blocked.data.error, /incomplete/i);

  const certified = await api(`/api/registrar/clearance/${readyCase.id}/certify`, {
    method: 'POST',
    headers
  });
  assert.equal(certified.status, 200);
  assert.ok(certified.data.certificateReference);
});

test('Registrar Officer can verify admission onboarding and approve Department Approved registration', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'registrar.kifle', password: 'Staff@2026' })
  });
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const admList = await api('/api/registrar/admissions', { headers });
  const pendingAdm = admList.data.admissions.find((a) => a.verification_status === 'Pending');
  assert.ok(pendingAdm);

  const verified = await api(`/api/registrar/admissions/${pendingAdm.id}/verify`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'verify', notes: 'Documents verified' })
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.admission.verification_status, 'Verified');

  const approvals = await api('/api/registrar/approvals?status=Department%20Approved', { headers });
  assert.ok(approvals.data.approvals.length >= 1);
  const regId = approvals.data.approvals[0].id;

  const approved = await api(`/api/registrar/approvals/${regId}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'approve' })
  });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.registration.status, 'Approved');

  const audit = await api('/api/registrar/audit', { headers });
  assert.equal(audit.status, 200);
  assert.ok(audit.data.events.some((e) => e.action_type === 'registrar_approve'));
});

test.after(() => {
  server.close();
  closeDb();
});
