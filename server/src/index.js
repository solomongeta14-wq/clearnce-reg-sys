import express from 'express';
import cors from 'cors';
import { getDb } from './db/connection.js';
import { seedDatabase } from './db/seed.js';
import authRoutes from './routes/auth.routes.js';
import platformRoutes from './routes/platform.routes.js';
import studentRoutes from './routes/student.routes.js';
import registrationRoutes from './routes/registration.routes.js';
import clearanceRoutes from './routes/clearance.routes.js';
import documentsRoutes from './routes/documents.routes.js';
import notificationsRoutes from './routes/notifications.routes.js';
import supportRoutes from './routes/support.routes.js';
import advisorRoutes from './routes/advisor.routes.js';
import departmentRoutes from './routes/department.routes.js';
import registrarRoutes from './routes/registrar.routes.js';
import libraryRoutes from './routes/library.routes.js';
import financeRoutes from './routes/finance.routes.js';
import dormitoryRoutes from './routes/dormitory.routes.js';
import propertyRoutes from './routes/property.routes.js';
import studentAffairsRoutes from './routes/studentAffairs.routes.js';
import adminRoutes from './routes/admin.routes.js';
import managementRoutes from './routes/management.routes.js';
import admissionsRoutes from './routes/admissions.routes.js';

export function createApp() {
  const db = getDb();
  seedDatabase(db);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ethiopian-university-reg-clearance' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/platform', platformRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/student/registration', registrationRoutes);
  app.use('/api/student/clearance', clearanceRoutes);
  app.use('/api/student/documents', documentsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/student/support', supportRoutes);
  app.use('/api/advisor', advisorRoutes);
  app.use('/api/department', departmentRoutes);
  app.use('/api/registrar', registrarRoutes);
  app.use('/api/library', libraryRoutes);
  app.use('/api/finance', financeRoutes);
  app.use('/api/dormitory', dormitoryRoutes);
  app.use('/api/property', propertyRoutes);
  app.use('/api/student-affairs', studentAffairsRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/management', managementRoutes);
  app.use('/api/admissions', admissionsRoutes);

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

if (process.argv[1] && process.argv[1].endsWith('index.js')) {
  const port = Number(process.env.PORT || 4000);
  const app = createApp();
  app.listen(port, () => {
    console.log(`Ethiopian University Portal API listening on http://localhost:${port}`);
  });
}
