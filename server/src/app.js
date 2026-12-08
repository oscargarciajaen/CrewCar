import express from 'express';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';

const app = express();

app.use(express.json());
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);

app.use((_req, _res, next) => {
  next(Object.assign(new Error('Route not found'), { status: 404 }));
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal Server Error' });
});

export default app;
