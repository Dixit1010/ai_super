const express = require('express');
const { AccessToken } = require('livekit-server-sdk');
const router = express.Router();
const logger = require('../utils/logger');

// Generate LiveKit access token
router.post('/token', async (req, res) => {
  try {
    const { roomName, participantName, participantIdentity } = req.body;

    if (!roomName || !participantName) {
      return res.status(400).json({
        success: false,
        error: 'Room name and participant name are required'
      });
    }

    // Check if LiveKit is configured
    if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
      return res.status(500).json({
        success: false,
        error: 'LiveKit not configured. Please set LIVEKIT_API_KEY and LIVEKIT_API_SECRET environment variables.'
      });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const wsUrl = process.env.LIVEKIT_URL || 'wss://your-livekit-url';

    // Create access token
    const at = new AccessToken(apiKey, apiSecret, {
      identity: participantIdentity || participantName,
      name: participantName,
    });

    // Grant permissions
    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    // Generate token
    const token = await at.toJwt();

    logger.info(`Generated LiveKit token for ${participantName} in room ${roomName}`);

    res.status(200).json({
      success: true,
      data: {
        token,
        wsUrl,
        roomName,
        participantName,
        participantIdentity: participantIdentity || participantName
      }
    });

  } catch (error) {
    logger.error('Error generating LiveKit token:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate access token'
    });
  }
});

// Get LiveKit configuration
router.get('/config', (req, res) => {
  try {
    const isConfigured = !!(process.env.LIVEKIT_API_KEY && process.env.LIVEKIT_API_SECRET);
    
    res.status(200).json({
      success: true,
      data: {
        isConfigured,
        wsUrl: process.env.LIVEKIT_URL || 'wss://your-livekit-url',
        hasApiKey: !!process.env.LIVEKIT_API_KEY,
        hasApiSecret: !!process.env.LIVEKIT_API_SECRET
      }
    });
  } catch (error) {
    logger.error('Error getting LiveKit config:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get LiveKit configuration'
    });
  }
});

module.exports = router;
