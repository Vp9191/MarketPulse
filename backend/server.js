require('dotenv').config();
const express = require('express');
const cors = require('cors');

const marketRoutes = require('./routes/market');
const healthRoutes = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 5000;

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.originalUrl} → ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use('/api/market', marketRoutes);
app.use('/api/health', healthRoutes);

// Root route
app.get('/', (req, res) => {
  res.json({
    name: 'MarketPulse API',
    version: '2.0.0',
    provider: 'Finnhub (60 req/min)',
    endpoints: [
      'GET /api/health',
      'GET /api/market/quote/:symbol',
      'GET /api/market/chart/:symbol',
      'GET /api/market/search?q=keyword',
      'GET /api/market/profile/:symbol',
      'GET /api/market/news/:symbol',
      'GET /api/market/news-general',
      'GET /api/market/recommendations/:symbol',
      'GET /api/market/market-status',
      'GET /api/market/status',
    ],
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// ─── Start ──────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 MarketPulse API v2.0 running on http://localhost:${PORT}`);
  console.log(`   Provider: Finnhub (60 req/min)`);
  console.log(`   Health: http://localhost:${PORT}/api/health`);
  console.log(`   Key: ${process.env.FINNHUB_API_KEY ? '✓ configured' : '✗ missing'}\n`);
});
