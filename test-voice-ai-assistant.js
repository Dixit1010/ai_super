#!/usr/bin/env node

/**
 * Voice AI Assistant Test Script
 * Demonstrates the voice AI assistant behavior according to the specified rules
 */

const axios = require('axios');

const API_BASE_URL = 'http://localhost:5000';

// Test cases for the Voice AI Assistant
const testCases = [
  {
    name: "Initialize Voice Call",
    test: async () => {
      const response = await axios.post(`${API_BASE_URL}/api/voice-ai/call/initialize`, {
        callerId: 'test-caller-001',
        roomName: 'test-room-001'
      });
      console.log('✅ Voice call initialized:', response.data.data);
      return response.data.data;
    }
  },
  {
    name: "Known Question - Working Hours",
    test: async (callData) => {
      const response = await axios.post(`${API_BASE_URL}/api/voice-ai/call/question`, {
        callerId: callData.callerId,
        question: "What are your working hours on weekends?"
      });
      console.log('✅ Voice question processed:', response.data.data);
      return response.data.data;
    }
  },
  {
    name: "Unknown Question - Bridal Services",
    test: async (callData) => {
      const response = await axios.post(`${API_BASE_URL}/api/voice-ai/call/question`, {
        callerId: callData.callerId,
        question: "Do you provide bridal makeup services?"
      });
      console.log('✅ Unknown question escalated:', response.data.data);
      return response.data.data;
    }
  },
  {
    name: "Supervisor Response",
    test: async (questionData) => {
      if (questionData.escalated && questionData.requestId) {
        const response = await axios.post(`${API_BASE_URL}/api/voice-ai/call/supervisor-response`, {
          requestId: questionData.requestId,
          response: "Yes, we offer comprehensive bridal makeup services including trial sessions.",
          supervisorId: 'supervisor_001'
        });
        console.log('✅ Supervisor response processed:', response.data.data);
        return response.data.data;
      } else {
        console.log('⚠️ No escalated question to respond to');
        return null;
      }
    }
  },
  {
    name: "Check Active Calls Status",
    test: async () => {
      const response = await axios.get(`${API_BASE_URL}/api/voice-ai/call/status`);
      console.log('✅ Active calls status:', response.data.data);
      return response.data.data;
    }
  },
  {
    name: "End Voice Call",
    test: async (callData) => {
      const response = await axios.post(`${API_BASE_URL}/api/voice-ai/call/end`, {
        callerId: callData.callerId
      });
      console.log('✅ Voice call ended:', response.data.data);
      return response.data.data;
    }
  }
];

async function testVoiceAIAssistant() {
  console.log('🎤 Voice AI Assistant Test Suite');
  console.log('================================\n');

  let callData = null;
  let questionData = null;

  for (const testCase of testCases) {
    console.log(`📝 Test: ${testCase.name}`);
    
    try {
      if (testCase.name === "Initialize Voice Call") {
        callData = await testCase.test();
      } else if (testCase.name === "Supervisor Response") {
        await testCase.test(questionData);
      } else if (testCase.name === "End Voice Call") {
        await testCase.test(callData);
      } else if (testCase.name.includes("Question")) {
        questionData = await testCase.test(callData);
      } else {
        await testCase.test();
      }
      
      console.log('✅ Test completed\n');
      
    } catch (error) {
      console.log(`❌ Test failed: ${error.message}\n`);
    }
  }

  console.log('🎯 Voice AI Assistant Test Suite Complete!');
  console.log('\nKey Features Tested:');
  console.log('• Voice call initialization with LiveKit');
  console.log('• Knowledge base question processing');
  console.log('• Supervisor escalation for unknown questions');
  console.log('• Real-time supervisor response handling');
  console.log('• Active calls monitoring');
  console.log('• Call session management');
}

// Run the test
if (require.main === module) {
  testVoiceAIAssistant().catch(console.error);
}

module.exports = { testVoiceAIAssistant };
