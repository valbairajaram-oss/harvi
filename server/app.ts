import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { pool } from './db.js';
import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import settingsRoutes from './routes/settings.js';
import customersRoutes from './routes/customers.js';
import visitsRoutes from './routes/visits.js';
import portfoliosRoutes from './routes/portfolios.js';
import templatesRoutes from './routes/templates.js';
import importExportRoutes from './routes/importExport.js';
import ledgerRoutes from './routes/ledger.js';
import agricultureRoutes from './routes/agriculture.js';
import relativesRoutes from './routes/relatives.js';
import webProductsRoutes from './routes/webProducts.js';
import tapalRoutes from './routes/tapal.js';
import todosRoutes from './routes/todos.js';
import calculatorsRoutes from './routes/calculators.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'connected' });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err?.message || 'Database error' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/visits', visitsRoutes);
app.use('/api/portfolios', portfoliosRoutes);
// Document upload is hidden/disabled per user request
app.use('/api/documents', (_req, res) => {
  res.status(404).json({ error: 'Document upload is currently disabled' });
});
app.use('/api/templates', templatesRoutes);
app.use('/api/ledger', ledgerRoutes);
app.use('/api/agriculture', agricultureRoutes);
app.use('/api/relatives', relativesRoutes);
app.use('/api/web-products', webProductsRoutes);
app.use('/api/tapal', tapalRoutes);
app.use('/api/todos', todosRoutes);
app.use('/api/calculators', calculatorsRoutes);
app.use('/api', importExportRoutes);

const distDir = path.resolve(process.cwd(), 'dist');
if (!process.env.VERCEL && fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled API error:', err);
  res.status(err?.status || 500).json({ error: err?.message || 'Internal server error' });
});

export default app;
