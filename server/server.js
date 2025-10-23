const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const aiRoutes = require('./routes/aiRoutes');
const supervisorRoutes = require('./routes/supervisorRoutes');
const knowledgeRoutes = require('./routes/knowledgeRoutes');
const livekitRoutes = require('./routes/livekitRoutes');
const voiceAIRoutes = require('./routes/voiceAIRoutes');

const logger = require('./utils/logger');
const { errorHandler } = require('./utils/errorHandler');
const startCallListener = require('./utils/callListener');

const app = express();
const PORT = process.env.PORT || 5000;

// 🔒 Security Middleware
app.use(helmet());

// 🚫 Rate Limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// 🌍 Fixed & Open CORS Middleware
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'http://localhost:3000',
      'https://yourdomain.com',
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

// ✅ Handle preflight requests
app.options('*', cors());

// 🧾 Logger
app.use(
  morgan('combined', {
    stream: { write: (message) => logger.info(message.trim()) },
  })
);

// 🧩 Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 🧠 MongoDB Connection
mongoose
  .connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-supervisor')
  .then(() => logger.info('✅ MongoDB Connected'))
  .catch((error) => {
    logger.error('❌ MongoDB connection error:', error);
    process.exit(1);
  });

// 💓 Health Check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// 🧩 API Routes
app.use('/api/ai', aiRoutes);
app.use('/api/supervisor', supervisorRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/livekit', livekitRoutes);
app.use('/api/voice-ai', voiceAIRoutes);

// ✅ Alias for older endpoint
app.get('/api/supervisor/stats', (req, res, next) => {
  req.url = '/dashboard';
  next();
}, supervisorRoutes);

// ❌ 404 Route
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.originalUrl,
  });
});

// 🧯 Error Handler
app.use(errorHandler);

// 🛑 Graceful Shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  mongoose.connection.close(() => {
    logger.info('MongoDB connection closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  mongoose.connection.close(() => {
    logger.info('MongoDB connection closed');
    process.exit(0);
  });
});

// 🚀 Start Server
app.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`);
  logger.info(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);

  if (
    process.env.LIVEKIT_API_KEY &&
    process.env.LIVEKIT_API_SECRET &&
    process.env.LIVEKIT_URL
  ) {
    startCallListener()
      .then(() => logger.info('📞 LiveKit call listener started'))
      .catch((err) => logger.error('❌ Error starting LiveKit listener:', err));
  } else {
    logger.info('📞 LiveKit not configured - skipping call listener');
  }
});

module.exports = app;
