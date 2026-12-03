const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const healthRoutes = require('./routes/health.routes');

const app = express();

// Configure CORS so the React frontend can communicate with this API
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// Routes
app.use('/api/health', healthRoutes);

module.exports = app;
