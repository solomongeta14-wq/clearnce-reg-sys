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

test('Finance endpoints block unauthorized roles and grade tampering', async () => {
  const stuLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  const stuAttempt = await api('/api/finance/balances', {
    headers: { Authorization: `Bearer ${stuLogin.data.token}` }
  });
  assert.equal(stuAttempt.status, 403);

  const finLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'fin.officer', password: 'Staff@2026' })
  });
  assert.equal(finLogin.status, 200);
  const finHeaders = { Authorization: `Bearer ${finLogin.data.token}` };

  const gradeEdit = await api('/api/finance/academic-records/1', { method: 'PATCH', headers: finHeaders });
  assert.equal(gradeEdit.status, 403);
});

test('Finance officer cannot clear student with outstanding balance until payment is verified', async () => {
  const finLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'fin.officer', password: 'Staff@2026' })
  });
  const headers = { Authorization: `Bearer ${finLogin.data.token}` };

  const tasks = await api('/api/finance/tasks?status=Pending', { headers });
  const balanceTask = tasks.data.tasks.find((t) => t.total_outstanding > 0);
  assert.ok(balanceTask);

  // Blocked from marking Approved while balance > 0
  const blocked = await api(`/api/finance/tasks/${balanceTask.task_id}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved' })
  });
  assert.equal(blocked.status, 400);
  assert.match(blocked.data.error, /outstanding balance/i);

  // Verify pending payment transaction
  const payments = await api('/api/finance/payments?status=Pending', { headers });
  assert.ok(payments.data.transactions.length >= 1);
  const txnId = payments.data.transactions[0].id;

  const verified = await api(`/api/finance/payments/${txnId}/verify`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Verified', notes: 'Confirmed on CBE bank statement' })
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.transaction.verification_status, 'Verified');

  // Now officer can clear the FIN task
  const cleared = await api(`/api/finance/tasks/${balanceTask.task_id}/decide`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ decision: 'Approved', notes: 'Balance settled via TXN-CBE-2026-99412' })
  });
  assert.equal(cleared.status, 200);
  assert.equal(cleared.data.task.status, 'Approved');

  const audit = await api('/api/finance/audit', { headers });
  assert.ok(audit.data.events.some((e) => e.action_type === 'payment_verified'));
});

test.after(() => {
  server.close();
  closeDb();
});
