import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.js';
import groupsRouter from './routes/groups.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'expense-splitter-api' });
});

app.use('/api/auth', authRouter);
app.use('/api/groups', groupsRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
