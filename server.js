require('dotenv').config();
const express = require('express');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');

const authRoutes = require('./routes/auth');
const auditRoutes = require('./routes/audit');

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy (nginx)
app.set('trust proxy', 1);

// Middleware
app.use(compression());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many requests. Please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false
});

const auditLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Audit rate limit reached. Wait a moment before trying again.' }
});

// Static files — no cache on HTML/JS/CSS for dev, long cache on assets
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
      res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    } else {
      res.set('Cache-Control', 'public, max-age=86400');
    }
  }
}));

// API routes
app.use('/api/auth', apiLimiter, authRoutes);
app.use('/api', auditLimiter, auditRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '2.0' }));

// SPA fallback — serve index.html for non-API, non-static routes
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n🚀 SiteScope v2.0 — Website Audit Platform`);
  console.log(`   Running on http://localhost:${PORT}\n`);
});
