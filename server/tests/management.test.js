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
  return { status: res.status, data: json, rawText: text };
}

test('Management endpoints return strictly aggregated, de-identified data and enforce read-only operational boundaries', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'uni.president', password: 'Staff@2026' })
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.role, 'management');
  const headers = { Authorization: `Bearer ${login.data.token}` };

  // Overview
  const overview = await api('/api/management/overview', { headers });
  assert.equal(overview.status, 200);
  assert.ok(overview.data.cards);
  assert.ok(typeof overview.data.cards.totalActiveStudents === 'number');
  assert.ok(overview.data.metricDefinitions?.registrationCompletionRate);
  assert.ok(overview.data.lastUpdatedAt);
  assert.ok(!overview.rawText.includes('full_name'));
  assert.ok(!overview.rawText.includes('student_id_number'));
  assert.ok(!overview.rawText.includes('Abebe'));

  // Registration & Clearance Analytics
  const regAnalytics = await api('/api/management/registration-analytics', { headers });
  assert.equal(regAnalytics.status, 200);
  assert.ok(Array.isArray(regAnalytics.data.byStatus));
  assert.ok(Array.isArray(regAnalytics.data.byModality));

  const clrAnalytics = await api('/api/management/clearance-analytics', { headers });
  assert.equal(clrAnalytics.status, 200);
  assert.ok(Array.isArray(clrAnalytics.data.byCaseStatus));

  // Population, Comparison, Performance
  const pop = await api('/api/management/population', { headers });
  assert.equal(pop.status, 200);
  assert.ok(Array.isArray(pop.data.population));
  assert.ok(!pop.rawText.includes('student_id_number'));

  const comp = await api('/api/management/comparison', { headers });
  assert.equal(comp.status, 200);
  assert.ok(Array.isArray(comp.data.departments));

  const perf = await api('/api/management/performance', { headers });
  assert.equal(perf.status, 200);
  assert.ok(Array.isArray(perf.data.offices));

  // CSV export is aggregated & de-identified
  const csv = await api('/api/management/reports/export', { headers });
  assert.equal(csv.status, 200);
  assert.ok(csv.rawText.includes('Faculty,Department,Program,Total Active Students,Registered Students'));
  assert.ok(!csv.rawText.includes('full_name'));
  assert.ok(!csv.rawText.includes('student_id_number'));

  // Announcements read & publish
  const annCreate = await api('/api/management/announcements', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      title: 'Semester Registration Executive Notice',
      body: 'All colleges should monitor registration completion milestones.',
      department: 'All',
      priority: 'normal'
    })
  });
  assert.equal(annCreate.status, 201);

  const annList = await api('/api/management/announcements', { headers });
  assert.equal(annList.status, 200);
  assert.ok(annList.data.announcements.some((a) => a.title === 'Semester Registration Executive Notice'));

  // Read-only / separation of duties checks
  const opApprove = await api('/api/management/operational-approve', {
    method: 'POST',
    headers,
    body: JSON.stringify({})
  });
  assert.equal(opApprove.status, 403);

  const regApprove = await api('/api/registrar/approvals', { headers });
  assert.equal(regApprove.status, 403);

  const adminUsers = await api('/api/admin/users', { headers });
  assert.equal(adminUsers.status, 403);
});

test('Students are forbidden from accessing management endpoints', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const overview = await api('/api/management/overview', { headers });
  assert.equal(overview.status, 403);
});

test.after(() => {
  server.close();
  closeDb();
});
