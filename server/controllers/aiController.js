const HelpRequest = require('../models/HelpRequest');
const KnowledgeBase = require('../models/KnowledgeBase');
const { AccessToken } = require('livekit-server-sdk');
const logger = require('../utils/logger');

/**
 * AI Assistant for help-desk system
 * Follows specific rules for answering, escalating, and learning
 */
const processCall = async (req, res) => {
  try {
    const { message, customerId, category = 'general', requestCall = false } = req.body;

    if (!message || !customerId) {
      return res.status(400).json({
        success: false,
        error: 'Message and customerId are required'
      });
    }

    logger.info(`AI Assistant processing: "${message}" from customer ${customerId}`);

    // Check if customer wants to speak live
    if (requestCall || message.toLowerCase().includes('talk to someone') || 
        message.toLowerCase().includes('speak to') || 
        message.toLowerCase().includes('call') ||
        message.toLowerCase().includes('immediately')) {
      
      return await handleCallRequest(req, res, customerId, message);
    }

    // Search knowledge base for similar questions
    const knowledgeEntries = await KnowledgeBase.search(message, category);
    
    let aiResponse = null;
    let escalated = false;
    let knowledgeEntry = null;

    if (knowledgeEntries.length > 0) {
      // Found a match in knowledge base
      knowledgeEntry = knowledgeEntries[0];
      
      // Check confidence threshold
      if (knowledgeEntry.confidence > 0.7) {
        aiResponse = `Sure! Here's what you need to know: ${knowledgeEntry.answer}`;
        
        // Increment usage count
        await knowledgeEntry.incrementUsage();
        
        logger.info(`AI Assistant answered with knowledge base entry: ${knowledgeEntry._id}`);
      } else {
        escalated = true;
        aiResponse = "Let me check with my supervisor and get back to you.";
        logger.info(`Low confidence match (${knowledgeEntry.confidence}), escalating to supervisor`);
      }
    } else {
      escalated = true;
      aiResponse = "Let me check with my supervisor and get back to you.";
      logger.info('No knowledge base match found, escalating to supervisor');
    }

    // Create help request record
    const helpRequest = new HelpRequest({
      customerId,
      message,
      aiResponse,
      category,
      status: escalated ? 'pending' : 'resolved',
      priority: escalated ? 'medium' : 'low'
    });

    await helpRequest.save();

    // If escalated, trigger request_help event
    if (escalated) {
      logger.info(`Request escalated with ID: ${helpRequest._id} - triggering request_help event`);
      
      // Set timeout to mark as unresolved after 30 minutes
      setTimeout(async () => {
        try {
          const request = await HelpRequest.findById(helpRequest._id);
          if (request && request.status === 'pending') {
            await request.markUnresolved();
            logger.info(`Request ${helpRequest._id} marked as unresolved due to timeout`);
          }
        } catch (error) {
          logger.error('Error handling timeout:', error);
        }
      }, 30 * 60 * 1000); // 30 minutes
    }

    res.status(200).json({
      success: true,
      data: {
        requestId: helpRequest._id,
        aiResponse,
        escalated,
        knowledgeEntryId: knowledgeEntry?._id,
        confidence: knowledgeEntry?.confidence || 0,
        event: escalated ? 'request_help' : 'ai_answered'
      }
    });

  } catch (error) {
    logger.error('Error processing call:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while processing call'
    });
  }
};

/**
 * Handle call request - generate LiveKit token and room
 */
const handleCallRequest = async (req, res, customerId, message) => {
  try {
    // Check if LiveKit is configured
    if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
      return res.status(500).json({
        success: false,
        error: 'Live calling not available. Let me check with my supervisor and get back to you.',
        escalated: true
      });
    }

    const roomName = `support-${customerId}-${Date.now()}`;
    const participantName = `Customer-${customerId}`;
    
    // Generate LiveKit token
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const wsUrl = process.env.LIVEKIT_URL || 'wss://your-livekit-url';

    const at = new AccessToken(apiKey, apiSecret, {
      identity: `customer-${customerId}`,
      name: participantName,
    });

    at.addGrant({
      room: roomName,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();

    // Log the call request
    const helpRequest = new HelpRequest({
      customerId,
      message,
      aiResponse: "Sure, connecting you to a supervisor now.",
      category: 'call_request',
      status: 'pending',
      priority: 'high'
    });

    await helpRequest.save();

    logger.info(`AI requested a supervisor call for customer ${customerId} in room ${roomName}`);

    res.status(200).json({
      success: true,
      data: {
        requestId: helpRequest._id,
        aiResponse: "Sure, connecting you to a supervisor now.",
        escalated: true,
        event: 'call_requested',
        callInfo: {
          token,
          wsUrl,
          roomName,
          participantName
        }
      }
    });

  } catch (error) {
    logger.error('Error handling call request:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to initiate call. Let me check with my supervisor and get back to you.',
      escalated: true
    });
  }
};

/**
 * Get AI knowledge base entries
 */
const getKnowledgeBase = async (req, res) => {
  try {
    const { category, limit = 50, search } = req.query;
    
    let query = { isActive: true };
    
    if (category) {
      query.category = category;
    }
    
    let knowledgeEntries;
    
    if (search) {
      knowledgeEntries = await KnowledgeBase.search(search, category);
    } else {
      knowledgeEntries = await KnowledgeBase.find(query)
        .sort({ usageCount: -1, lastUsed: -1 })
        .limit(parseInt(limit));
    }

    res.status(200).json({
      success: true,
      data: knowledgeEntries
    });

  } catch (error) {
    logger.error('Error fetching knowledge base:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while fetching knowledge base'
    });
  }
};

/**
 * Get AI statistics
 */
const getAIStats = async (req, res) => {
  try {
    const totalRequests = await HelpRequest.countDocuments();
    const resolvedByAI = await HelpRequest.countDocuments({ 
      status: 'resolved', 
      aiResponse: { $ne: null } 
    });
    const escalatedRequests = await HelpRequest.countDocuments({ 
      status: 'pending' 
    });
    const knowledgeEntries = await KnowledgeBase.countDocuments({ isActive: true });

    const stats = {
      totalRequests,
      resolvedByAI,
      escalatedRequests,
      knowledgeEntries,
      aiResolutionRate: totalRequests > 0 ? (resolvedByAI / totalRequests * 100).toFixed(2) : 0
    };

    res.status(200).json({
      success: true,
      data: stats
    });

  } catch (error) {
    logger.error('Error fetching AI stats:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while fetching AI stats'
    });
  }
};


module.exports = {
  processCall,
  getKnowledgeBase,
  getAIStats
};
