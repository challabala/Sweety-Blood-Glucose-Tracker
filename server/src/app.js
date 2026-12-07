const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const readingRoutes = require('./routes/reading.routes');
const reportRoutes = require('./routes/report.routes');

const app = express();
app.disable('x-powered-by');

const PRODUCTION_CLIENT_ORIGIN = 'https://sweety-blood-glucose-tracker-three.vercel.app';
const DEVELOPMENT_CLIENT_ORIGIN = 'http://localhost:5173';
const allowedOrigins = new Set([PRODUCTION_CLIENT_ORIGIN]);

if (env.nodeEnv === 'production') {
  if (env.clientUrl && env.clientUrl !== DEVELOPMENT_CLIENT_ORIGIN) {
    allowedOrigins.add(env.clientUrl);
  }
} else {
  allowedOrigins.add(DEVELOPMENT_CLIENT_ORIGIN);
  if (env.clientUrl) allowedOrigins.add(env.clientUrl);
}

// Configure CORS so the React frontend can communicate with credentials (HTTP-only cookies)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, false);
      if (allowedOrigins.has(origin)) return callback(null, origin);

      const error = new Error('Origin not allowed by CORS');
      error.statusCode = 403;
      return callback(error);
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204,
  })
);

// Parse incoming JSON request bodies (with sensible payload limit) and cookies
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/readings', readingRoutes);
app.use('/api/reports', reportRoutes);

// Global error handler (avoids leaking stack traces or internals)
app.use((err, _req, res, _next) => {
  if (!err.statusCode || err.statusCode >= 500) {
    if (env.nodeEnv === 'production') {
      console.error('Request failed:', err.code || err.name || 'unknown error');
    } else {
      console.error(err);
    }
  }
  res.status(err.statusCode || 500).json({
    error: err.statusCode ? err.message : 'Internal server error',
  });
});

module.exports = app;
