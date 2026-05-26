require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');

const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');

// Routes
const authRoutes = require('./src/routes/auth');
const recruiterRoutes = require('./src/routes/recruiters');
const campaignRoutes = require('./src/routes/campaigns');
const resumeRoutes = require('./src/routes/resume');
const dashboardRoutes = require('./src/routes/dashboard');
const emailRoutes = require('./src/routes/emails');
const aiResumeRoutes = require('./src/routes/aiResume');

const app = express();

// Connect DB
connectDB();

// Security middleware
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 200,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

// CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Logging
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

// Static uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/recruiters', recruiterRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/resume', resumeRoutes);
app.use('/api/ai-resume', aiResumeRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/emails', emailRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'OK', timestamp: new Date().toISOString() }));

// 404 handler
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));

// Error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📧 JobMailer AI Backend — ${process.env.NODE_ENV} mode`);

  // Auto-resume any campaigns that were "running" before server restart
  setTimeout(async () => {
    try {
      const Campaign = require('./src/models/Campaign');
      const { startCampaignProcessor } = require('./src/services/campaignProcessor');
      const running = await Campaign.find({ status: 'running' }).lean();
      if (running.length) {
        console.log(`[Startup] ▶ Auto-resuming ${running.length} running campaign(s)...`);
        running.forEach((c) => startCampaignProcessor(c._id, c.user));
      }
    } catch (e) {
      console.error('[Startup] Auto-resume error:', e.message);
    }
  }, 2000); // wait 2s for DB connection to settle
});

module.exports = app;
