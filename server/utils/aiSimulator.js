// utils/aiSimulator.js
const KnowledgeBase = require('../models/KnowledgeBase');
const logger = require('./logger');

const fakeResponses = {
  'What are your salon hours?': "We're open Mon-Fri 9am-7pm, Sat 8am-6pm, Sun 10am-4pm.",
  'How much does a haircut cost?': "Haircuts start at $25 for men, $35 for women."
};

async function getResponse(question) {
  // Try KB first
  const kbEntry = await KnowledgeBase.findOne({ question: { $regex: new RegExp(question, 'i') } });
  if (kbEntry) {
    return kbEntry.answer;
  }

  // Fallback to fakeResponses
  if (fakeResponses[question]) {
    return fakeResponses[question];
  }

  // Cannot answer
  return null;
}

module.exports = { getResponse };
