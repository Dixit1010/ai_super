#!/usr/bin/env node

/**
 * AI Assistant Test Script
 * Demonstrates the AI assistant behavior according to the specified rules
 */

const axios = require('axios');

const API_BASE_URL = 'http://localhost:5000';

// Test cases for the AI Assistant
const testCases = [
  {
    name: "Known Question - Working Hours",
    message: "What are your working hours on weekends?",
    expectedBehavior: "AI should answer directly"
  },
  {
    name: "Unknown Question - Bridal Services",
    message: "Do you provide bridal makeup services?",
    expectedBehavior: "AI should escalate to supervisor"
  },
  {
    name: "Call Request - Immediate Help",
    message: "I need to talk to someone immediately",
    expectedBehavior: "AI should trigger LiveKit call"
  },
  {
    name: "Call Request - Speak to Someone",
    message: "Can I speak to a supervisor?",
    expectedBehavior: "AI should trigger LiveKit call"
  },
  {
    name: "General Question - Services",
    message: "What services do you offer?",
    expectedBehavior: "AI should answer or escalate based on knowledge base"
  }
];

async function testAIAssistant() {
  console.log('🤖 AI Assistant Test Suite');
  console.log('========================\n');

  for (const testCase of testCases) {
    console.log(`📝 Test: ${testCase.name}`);
    console.log(`💬 Message: "${testCase.message}"`);
    console.log(`🎯 Expected: ${testCase.expectedBehavior}`);
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/ai/ask`, {
        customerId: `test-customer-${Date.now()}`,
        question: testCase.message
      });

      const { aiResponse, escalated, event, callInfo } = response.data.data;
      
      console.log(`🤖 AI Response: "${aiResponse}"`);
      console.log(`📊 Escalated: ${escalated}`);
      console.log(`🎪 Event: ${event}`);
      
      if (callInfo) {
        console.log(`📞 Call Info: Room ${callInfo.roomName}`);
      }
      
      console.log('✅ Test completed\n');
      
    } catch (error) {
      console.log(`❌ Test failed: ${error.message}\n`);
    }
  }
}

// Run the test
if (require.main === module) {
  testAIAssistant().catch(console.error);
}

module.exports = { testAIAssistant };
