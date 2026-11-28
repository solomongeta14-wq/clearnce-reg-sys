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

test('Admissions batch preview validates rows before commit and enforces supervisor authority for ID allocation and activation', async () => {
  const officerLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'adm.officer', password: 'Staff@2026' })
  });
  assert.equal(officerLogin.status, 200);
  const officerHeaders = { Authorization: `Bearer ${officerLogin.data.token}` };

  const overview = await api('/api/admissions/overview', { headers: officerHeaders });
  assert.equal(overview.status, 200);
  assert.ok(overview.data.cards.totalAdmittedRecords >= 6);
  assert.ok(overview.data.duplicateWarnings.length >= 1);

  // Batch preview with 1 valid row and 1 invalid row
  const preview = await api('/api/admissions/batches/preview', {
    method: 'POST',
    headers: officerHeaders,
    body: JSON.stringify({
      intakeYear: '2026/2027',
      program: 'BSc in Software Engineering',
      sourceSystem: 'MoE Placement CSV',
      rows: [
        {
          reference_number: 'ADM-2026-990001',
          full_name: 'Mekdes Alemu',
          full_name_am: 'መቅደስ አለሙ',
          email: 'mekdes.a@eu.edu.et',
          department: 'Software Engineering',
          faculty: 'College of Computing & Informatics',
          admission_type: 'Regular'
        },
        {
          reference_number: 'ADM-2026-990002',
          full_name: 'Bad Email Student',
          email: 'not-an-email',
          department: 'Software Engineering',
          faculty: 'College of Computing & Informatics'
        }
      ]
    })
  });
  assert.equal(preview.status, 201);
  assert.equal(preview.data.batch.valid_rows, 1);
  assert.equal(preview.data.batch.error_rows, 1);
  assert.equal(preview.data.batch.status, 'Previewed');

  // Commit batch (only valid rows committed)
  const commit = await api(`/api/admissions/batches/${preview.data.batch.id}/commit`, {
    method: 'POST',
    headers: officerHeaders
  });
  assert.equal(commit.status, 200);
  assert.equal(commit.data.committedCount, 1);

  // Officer cannot allocate Student ID or activate record (403)
  const students = await api('/api/admissions/students?search=Tigist', { headers: officerHeaders });
  const tigist = students.data.students[0];
  assert.ok(tigist);

  const officerIdAlloc = await api(`/api/admissions/id-allocation/${tigist.id}`, {
    method: 'POST',
    headers: officerHeaders,
    body: JSON.stringify({ studentIdNumber: 'ETS-9999/19' })
  });
  assert.equal(officerIdAlloc.status, 403);

  const officerActivate = await api(`/api/admissions/students/${tigist.id}/activate`, {
    method: 'POST',
    headers: officerHeaders
  });
  assert.equal(officerActivate.status, 403);

  // Supervisor can activate verified eligible record with allocated ID
  const supLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'adm.supervisor', password: 'Staff@2026' })
  });
  assert.equal(supLogin.status, 200);
  const supHeaders = { Authorization: `Bearer ${supLogin.data.token}` };

  // Unverified student cannot be activated (400)
  const pendingList = await api('/api/admissions/students?search=Selamawit', { headers: supHeaders });
  const selamawit = pendingList.data.students[0];
  const badActivate = await api(`/api/admissions/students/${selamawit.id}/activate`, {
    method: 'POST',
    headers: supHeaders
  });
  assert.equal(badActivate.status, 400);

  // Verified + ID-allocated Tigist can be activated
  const goodActivate = await api(`/api/admissions/students/${tigist.id}/activate`, {
    method: 'POST',
    headers: supHeaders
  });
  assert.equal(goodActivate.status, 200);
  assert.equal(goodActivate.data.student.onboarding_status, 'Activated');
});

test('Students are forbidden from accessing admissions endpoints', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username: 'abebe.bikila', password: 'Student@2026' })
  });
  assert.equal(login.status, 200);
  const headers = { Authorization: `Bearer ${login.data.token}` };

  const overview = await api('/api/admissions/overview', { headers });
  assert.equal(overview.status, 403);
});

test.after(() => {
  server.close();
  closeDb();
});
