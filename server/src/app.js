import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { config } from './config.js';
import { requireAuth } from './middleware/auth.js';
import { requireDb } from './middleware/requireDb.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import moduleRoutes from './routes/modules.js';
import lessonRoutes from './routes/lessons.js';
import assessmentRoutes from './routes/assessments.js';
import planRoutes from './routes/plan.js';
import reviewRoutes from './routes/review.js';
import statsRoutes from './routes/stats.js';
import projectRoutes from './routes/projects.js';
import noteRoutes from './routes/notes.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'up' : 'down' });
  });

  // Every route below needs the database.
  app.use('/api', requireDb);

  app.use('/api/auth', authRoutes);
  app.use('/api/modules', requireAuth, moduleRoutes);
  app.use('/api/lessons', requireAuth, lessonRoutes);
  app.use('/api/assessments', requireAuth, assessmentRoutes);
  app.use('/api/plan', requireAuth, planRoutes);
  app.use('/api/review', requireAuth, reviewRoutes);
  app.use('/api/stats', requireAuth, statsRoutes);
  app.use('/api/projects', requireAuth, projectRoutes);
  app.use('/api/notes', requireAuth, noteRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
