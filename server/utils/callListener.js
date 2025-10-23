// utils/callListener.js
const { RoomServiceClient } = require('livekit-server-sdk');
const aiSimulator = require('./aiSimulator');
const HelpRequest = require('../models/HelpRequest');
const logger = require('./logger');

let client = null;

if (process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET && process.env.LIVEKIT_URL) {
  client = new RoomServiceClient(
    process.env.LIVEKIT_API_KEY,
    process.env.LIVEKIT_API_SECRET,
    process.env.LIVEKIT_URL.replace('wss://', 'https://') // server REST URL
  );
}

async function startCallListener() {
  if (!client) {
    throw new Error('LiveKit client not initialized - missing environment variables');
  }
  
  logger.info('Initializing LiveKit call listener...');
  
  // Simulate listening to new calls
  setInterval(async () => {
    // Example: Simulate incoming call from a customer
    const fakeCall = {
      customerId: 'customer_001',
      message: 'What are your salon hours?'
    };

    logger.info(`Received call from ${fakeCall.customerId}: ${fakeCall.message}`);

    // AI response
    const aiResponse = await aiSimulator.getResponse(fakeCall.message);

    if (aiResponse) {
      logger.info(`AI responded: ${aiResponse}`);
      // Save HelpRequest with AI response
      const helpReq = new HelpRequest({
        customerId: fakeCall.customerId,
        message: fakeCall.message,
        aiResponse,
        status: 'resolved'
      });
      await helpReq.save();
      logger.info(`HelpRequest saved with AI response for ${fakeCall.customerId}`);
    } else {
      logger.info('AI could not answer, escalating to human supervisor...');
      // Save pending HelpRequest for human escalation
      const helpReq = new HelpRequest({
        customerId: fakeCall.customerId,
        message: fakeCall.message,
        status: 'pending'
      });
      await helpReq.save();
      logger.info(`HelpRequest saved for human escalation: ${helpReq._id}`);
    }
  }, 10000); // every 10 sec for demo
}

module.exports = startCallListener;
