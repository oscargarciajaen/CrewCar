import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import friendsRouter from './routes/friends.js';

const app = express();

const origenesPermitidos = [
  'http://localhost:5173',
  process.env.CORS_ORIGIN || '',
].filter(Boolean);

app.use(cors({ origin: origenesPermitidos }));

// Body parser global: Node fetch envía el cuerpo como text/plain, no application/json.
// express.json() lo consumiría sin parsearlo, así que lo leemos manualmente aquí.
// Métodos sin body (GET, HEAD, DELETE, OPTIONS) no necesitan parsing.
app.use((req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'DELETE' || req.method === 'OPTIONS') {
    req.body = {};
    next();
    return;
  }
  let data = '';
  req.on('data', (chunk) => { data += chunk; });
  req.on('end', () => {
    try { req.body = data ? JSON.parse(data) : {}; } catch { req.body = {}; }
    next();
  });
});
app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api', friendsRouter);

app.use((_req, _res, next) => {
  next(Object.assign(new Error('Route not found'), { status: 404 }));
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Internal Server Error' });
});

export default app;
