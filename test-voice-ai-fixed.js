// Test script to verify Voice AI Assistant fixes
const axios = require('axios');

const API_BASE = 'http://localhost:5000/api';

async function testVoiceAI() {
  console.log('🧪 Testing Voice AI Assistant fixes...\n');

  try {
    // Test 1: Initialize voice call
    console.log('1. Testing voice call initialization...');
    const initResponse = await axios.post(`${API_BASE}/voice-ai/call/initialize`, {
      callerId: 'test_caller_001',
      roomName: 'test-room-001'
    });
    console.log('✅ Voice call initialized:', initResponse.data.data.greeting);

    // Test 2: Simulate multiple voice questions
    const testQuestions = [
      'What are your business hours?',
      'Do you offer hair coloring services?',
      'What are your prices for a haircut?',
      'Do you take walk-ins?',
      'What services do you offer?',
      'How do I book an appointment?',
      'What is your cancellation policy?',
      'Do you have parking available?'
    ];

    console.log('\n2. Testing voice question processing...');
    for (let i = 0; i < testQuestions.length; i++) {
      const question = testQuestions[i];
      console.log(`\n   Testing question ${i + 1}: "${question}"`);
      
      try {
        // Create a mock audio file (just a small buffer)
        const mockAudioBuffer = Buffer.from('mock audio data');
        const FormData = require('form-data');
        const form = new FormData();
        form.append('callerId', 'test_caller_001');
        form.append('roomName', 'test-room-001');
        form.append('audio', mockAudioBuffer, { filename: 'test.webm', contentType: 'audio/webm' });

        const questionResponse = await axios.post(`${API_BASE}/voice-ai/call/question`, form, {
          headers: form.getHeaders(),
          timeout: 10000
        });

        const data = questionResponse.data.data;
        console.log(`   ✅ Response: "${data.response}"`);
        console.log(`   📝 Transcription: "${data.transcription}"`);
        console.log(`   🔄 Escalated: ${data.escalated ? 'Yes' : 'No'}`);
        
        // Wait a bit between requests
        await new Promise(resolve => setTimeout(resolve, 1000));
        
      } catch (error) {
        console.log(`   ❌ Error: ${error.response?.data?.error || error.message}`);
      }
    }

    // Test 3: Check active calls
    console.log('\n3. Testing active calls status...');
    const statusResponse = await axios.get(`${API_BASE}/voice-ai/call/status`);
    console.log('✅ Active calls:', statusResponse.data.data.activeCalls.length);
    console.log('✅ Pending requests:', statusResponse.data.data.pendingRequests.length);

    // Test 4: End voice call
    console.log('\n4. Testing voice call termination...');
    const endResponse = await axios.post(`${API_BASE}/voice-ai/call/end`, {
      callerId: 'test_caller_001'
    });
    console.log('✅ Voice call ended:', endResponse.data.data.message);

    console.log('\n🎉 Voice AI Assistant test completed!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

// Run the test
testVoiceAI();
