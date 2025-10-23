// routes/aiRoutes.js
const express = require('express');
const router = express.Router();
const { processCall, getKnowledgeBase, getAIStats } = require('../controllers/aiController');

// ✅ AI Assistant endpoint - follows the specified rules
router.post('/ask', processCall);

// ✅ Get AI knowledge base
router.get('/knowledge', getKnowledgeBase);

// ✅ Get AI statistics
router.get('/stats', getAIStats);

module.exports = router;
