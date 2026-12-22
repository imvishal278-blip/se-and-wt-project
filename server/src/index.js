import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { connectDatabase, getDatabaseMode } from './config/db.js';
import { seedDatabase } from './seed/seedData.js';
import authRoutes from './routes/auth.js';
import rubricRoutes from './routes/rubrics.js';
import projectRoutes from './routes/projects.js';
import reviewRoutes from './routes/reviews.js';
import systemRoutes from './routes/system.js';

const PORT = Number(process.env.PORT || 5050);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDistDir = path.resolve(__dirname, '../../client/dist');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'sdg-student-project-portal-api',
    databaseMode: getDatabaseMode(),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/rubrics', rubricRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/system', systemRoutes);

if (fs.existsSync(clientDistDir)) {
  app.use(express.static(clientDistDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(clientDistDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

async function startServer() {
  const { mode } = await connectDatabase();
  await seedDatabase();
  app.listen(PORT, () => {
    console.log(`Portal API listening on http://localhost:${PORT} (${mode})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
