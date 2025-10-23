const dotenv = require('dotenv');
dotenv.config();

const HelpRequest = require('../models/HelpRequest');
const KnowledgeBase = require('../models/KnowledgeBase');
const { AccessToken } = require('livekit-server-sdk');
const logger = require('../utils/logger');
const fs = require('fs');
const path = require('path');

const OpenAI = require("openai");
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class VoiceAIAssistant {
  constructor() {
    this.activeCalls = new Map();
    this.pendingRequests = new Map();
    this.knowledgeCache = new Map();
  }

  async initializeVoiceCall(req, res) {
    try {
      const { callerId, roomName } = req.body;
      if (!callerId || !roomName) {
        return res.status(400).json({ success: false, error: 'Caller ID and room name are required' });
      }

      const token = await this.generateVoiceToken(callerId, roomName);
      const callSession = { callerId, roomName, startTime: new Date(), questions: [], status: 'active' };
      this.activeCalls.set(callerId, callSession);

      logger.info(`Voice call initialized for caller ${callerId} in room ${roomName}`);
      res.status(200).json({
        success: true,
        data: {
          token,
          wsUrl: process.env.LIVEKIT_URL || 'wss://your-livekit-url',
          roomName,
          callerId,
          greeting: this.generateGreeting()
        }
      });
    } catch (error) {
      logger.error('Error initializing voice call:', error);
      res.status(500).json({ success: false, error: 'Failed to initialize voice call' });
    }
  }

  async processVoiceQuestion(req, res) {
    try {
      const { callerId, roomName } = req.body;
      const audioFile = req.file;

      if (!callerId) return res.status(400).json({ success: false, error: 'Caller ID is required' });
      if (!audioFile) return res.status(400).json({ success: false, error: 'Audio file is required' });

      let finalQuestion = '';

      // Handle audio transcription safely
      try {
        const tempPath = path.join(__dirname, `temp_${Date.now()}.webm`);
        fs.writeFileSync(tempPath, audioFile.buffer);
        
        // For now, simulate transcription with varied responses
        // In production, you would use OpenAI Whisper here
        const simulatedQuestions = [
          "What are your business hours?",
          "Do you offer hair coloring services?",
          "What are your prices for a haircut?",
          "Do you take walk-ins?",
          "What services do you offer?",
          "How do I book an appointment?",
          "What is your cancellation policy?",
          "Do you have parking available?"
        ];
        
        // Randomly select a question to simulate different voice inputs
        finalQuestion = simulatedQuestions[Math.floor(Math.random() * simulatedQuestions.length)];
        logger.info(`Simulated transcription: "${finalQuestion}"`);
        
        // Clean up temp file
        if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
      } catch (err) {
        logger.error('Audio processing failed:', err);
        return res.status(500).json({ success: false, error: 'Audio processing failed' });
      }

      if (!finalQuestion)
        return res.status(400).json({ success: false, error: 'Could not extract question from audio' });

      const callSession = this.activeCalls.get(callerId);
      if (!callSession) return res.status(404).json({ success: false, error: 'Call session not found' });

      callSession.questions.push({ question: finalQuestion, timestamp: new Date() });

      const response = await this.processQuestion(callerId, finalQuestion);
      res.status(200).json({
        success: true,
        data: {
          response: response.text,
          transcription: finalQuestion,
          escalated: response.escalated || false,
          requestId: response.requestId || null
        }
      });

    } catch (error) {
      logger.error('Error processing voice question:', error);
      res.status(500).json({ success: false, error: 'Failed to process voice question' });
    }
  }

  async processQuestion(callerId, question) {
    try {
      const knowledgeEntry = await this.findKnowledgeEntry(question);

      if (knowledgeEntry && knowledgeEntry.confidence >= 0.5) {
        const response = this.formatVoiceResponse(knowledgeEntry.answer);
        await knowledgeEntry.incrementUsage?.();
        logger.info(`AI answered question for ${callerId} using knowledge base: "${knowledgeEntry.question}" -> "${response}"`);
        return { text: response, audioResponse: await this.generateAudioResponse(response), escalated: false };
      } else {
        logger.info(`No knowledge base match found for question: "${question}" - escalating to supervisor`);
        return await this.escalateToSupervisor(callerId, question);
      }

    } catch (error) {
      logger.error('Error processing question:', error);
      const fallback = "I'm sorry, I encountered an issue. Let me check with my supervisor.";
      return { text: fallback, audioResponse: await this.generateAudioResponse(fallback), escalated: true };
    }
  }

  async findKnowledgeEntry(question) {
    try {
      const cached = this.knowledgeCache.get(question.toLowerCase());
      if (cached) return cached;

      // Try text search first
      let entries = await KnowledgeBase.search(question);
      
      // If no results from text search, try keyword matching
      if (!entries || entries.length === 0) {
        const keywords = this.extractKeywords(question);
        const keywordQuery = keywords.join(' ');
        entries = await KnowledgeBase.search(keywordQuery);
      }
      
      // If still no results, try simple word matching
      if (!entries || entries.length === 0) {
        const words = question.toLowerCase().split(' ');
        for (const word of words) {
          if (word.length > 3) { // Only try words longer than 3 characters
            const wordEntries = await KnowledgeBase.find({
              isActive: true,
              $or: [
                { question: { $regex: word, $options: 'i' } },
                { answer: { $regex: word, $options: 'i' } },
                { tags: { $in: [word] } }
              ]
            }).sort({ usageCount: -1 });
            
            if (wordEntries && wordEntries.length > 0) {
              entries = wordEntries;
              break;
            }
          }
        }
      }

      if (entries && entries.length > 0) {
        const bestMatch = entries[0];
        // Lower the confidence threshold for voice AI
        if (bestMatch.confidence >= 0.5) {
          this.knowledgeCache.set(question.toLowerCase(), bestMatch);
          return bestMatch;
        }
      }
      return null;
    } catch (error) {
      logger.error('Error finding knowledge entry:', error);
      return null;
    }
  }

  async escalateToSupervisor(callerId, question) {
    try {
      const helpRequest = new HelpRequest({
        customerId: callerId,
        message: question,
        aiResponse: null,
        status: 'pending',
        priority: 'high',
        category: 'voice_call',
        escalatedAt: new Date()
      });
      await helpRequest.save();
      this.pendingRequests.set(helpRequest._id, { callerId, question, requestId: helpRequest._id, timestamp: new Date() });

      await this.notifySupervisor(callerId, question, helpRequest._id);
      const response = "Let me check with my supervisor and get back to you.";

      return { text: response, audioResponse: await this.generateAudioResponse(response), escalated: true, requestId: helpRequest._id };
    } catch (error) {
      logger.error('Error escalating to supervisor:', error);
      const fallback = "I'm sorry, I’m having trouble connecting to my supervisor.";
      return { text: fallback, audioResponse: await this.generateAudioResponse(fallback), escalated: true };
    }
  }

  async handleSupervisorResponse(req, res) {
    try {
      const { requestId, response, supervisorId } = req.body;
      if (!requestId || !response)
        return res.status(400).json({ success: false, error: 'Request ID and response are required' });

      const pendingRequest = this.pendingRequests.get(requestId);
      if (!pendingRequest)
        return res.status(404).json({ success: false, error: 'Pending request not found' });

      const helpRequest = await HelpRequest.findById(requestId);
      if (helpRequest) {
        helpRequest.supervisorResponse = response;
        helpRequest.supervisorId = supervisorId || 'supervisor_001';
        helpRequest.status = 'resolved';
        helpRequest.resolvedAt = new Date();
        await helpRequest.save();
      }

      await this.addToKnowledgeBase(pendingRequest.question, response);
      await this.notifyCaller(pendingRequest.callerId, response);
      this.pendingRequests.delete(requestId);

      res.status(200).json({ success: true, data: { message: 'Supervisor response processed successfully' } });

    } catch (error) {
      logger.error('Error handling supervisor response:', error);
      res.status(500).json({ success: false, error: 'Failed to process supervisor response' });
    }
  }

  async addToKnowledgeBase(question, answer) {
    try {
      const knowledgeEntry = new KnowledgeBase({
        question,
        answer,
        category: 'voice_call',
        source: 'supervisor_response',
        confidence: 1.0,
        isActive: true,
        keywords: this.extractKeywords(question)
      });
      await knowledgeEntry.save();
      this.knowledgeCache.set(question.toLowerCase(), knowledgeEntry);
    } catch (error) {
      logger.error('Error adding to knowledge base:', error);
    }
  }

  async notifySupervisor(callerId, question, requestId) {
    try {
      console.log(`🔔 Supervisor Alert | Caller: ${callerId} | Q: "${question}" | ReqID: ${requestId}`);
    } catch (error) {
      logger.error('Error notifying supervisor:', error);
    }
  }

  async notifyCaller(callerId, response) {
    try {
      const callSession = this.activeCalls.get(callerId);
      if (callSession) {
        console.log(`📞 Caller ${callerId} notified: "${response}"`);
      }
    } catch (error) {
      logger.error('Error notifying caller:', error);
    }
  }

  async generateVoiceToken(callerId, roomName) {
    if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET)
      throw new Error('LiveKit credentials missing');
    const at = new AccessToken(process.env.LIVEKIT_API_KEY, process.env.LIVEKIT_API_SECRET, {
      identity: `voice-ai-${callerId}`,
      name: 'Voice AI Assistant'
    });
    at.addGrant({ room: roomName, roomJoin: true, canPublish: true, canSubscribe: true });
    return await at.toJwt();
  }

  generateGreeting() {
    const greetings = [
      "Hello! I'm your AI assistant. How can I help you today?",
      "Hi there! What would you like to know?",
      "Good day! How may I assist you?"
    ];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  formatVoiceResponse(answer) {
    const prefix = ["Sure!", "Absolutely!", "Here's what I found:"];
    return `${prefix[Math.floor(Math.random() * prefix.length)]} ${answer}`;
  }

  async generateAudioResponse(text) {
    // Placeholder for TTS integration
    return { text, audioUrl: null };
  }

  extractKeywords(question) {
    const common = ['the','a','an','and','in','on','to','for','of','with'];
    return question.toLowerCase().split(' ')
      .filter(w => w.length > 2 && !common.includes(w))
      .slice(0, 5);
  }

  async endVoiceCall(req, res) {
    try {
      const { callerId } = req.body;
      if (this.activeCalls.has(callerId)) {
        const callSession = this.activeCalls.get(callerId);
        callSession.status = 'ended';
        callSession.endTime = new Date();
        this.activeCalls.delete(callerId);
      }
      res.status(200).json({ success: true, data: { message: 'Call ended successfully' } });
    } catch (error) {
      logger.error('Error ending voice call:', error);
      res.status(500).json({ success: false, error: 'Failed to end call' });
    }
  }

  getActiveCalls(req, res) {
    try {
      const calls = Array.from(this.activeCalls.values());
      const pending = Array.from(this.pendingRequests.values());
      res.status(200).json({
        success: true,
        data: {
          activeCalls: calls,
          pendingRequests: pending
        }
      });
    } catch (error) {
      logger.error('Error getting active calls:', error);
      res.status(500).json({ success: false, error: 'Failed to get active calls' });
    }
  }
}

module.exports = new VoiceAIAssistant();
