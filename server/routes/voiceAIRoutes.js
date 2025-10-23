const express = require('express');
const router = express.Router();
const voiceAI = require('../controllers/voiceAIController');
const multer = require('multer');

// Configure multer for memory storage
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Voice AI Assistant Routes

// Initialize voice call session
router.post('/call/initialize', (req, res) => {
  voiceAI.initializeVoiceCall(req, res);
});

// Process voice question (text or audio)
router.post('/call/question', upload.single('audio'), async (req, res) => {
  try {
    await voiceAI.processVoiceQuestion(req, res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Failed to process voice question' });
  }
});

// Handle supervisor response
router.post('/call/supervisor-response', (req, res) => {
  voiceAI.handleSupervisorResponse(req, res);
});

// End voice call session
router.post('/call/end', (req, res) => {
  voiceAI.endVoiceCall(req, res);
});

// Get active calls status
router.get('/call/status', (req, res) => {
  voiceAI.getActiveCalls(req, res);
});

module.exports = router;
