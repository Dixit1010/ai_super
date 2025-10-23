const HelpRequest = require('../models/HelpRequest');
const KnowledgeBase = require('../models/KnowledgeBase');
const logger = require('../utils/logger');

/**
 * Get all help requests with optional filtering
 */
const getRequests = async (req, res) => {
  try {
    const { status, limit = 50, page = 1, sortBy = 'escalatedAt', sortOrder = 'desc' } = req.query;
    
    let query = {};
    
    if (status) query.status = status;
    
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const requests = await HelpRequest.find(query)
      .sort(sortOptions)
      .limit(parseInt(limit))
      .skip(skip)
      .populate('knowledgeBaseEntryId', 'question answer category');
    
    const total = await HelpRequest.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        requests,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching requests:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while fetching requests'
    });
  }
};

/**
 * Get a specific request by ID
 */
const getRequestById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const request = await HelpRequest.findById(id)
      .populate('knowledgeBaseEntryId', 'question answer category');
    
    if (!request) {
      return res.status(404).json({ success: false, error: 'Request not found' });
    }
    
    res.status(200).json({ success: true, data: request });

  } catch (error) {
    logger.error('Error fetching request:', error);
    res.status(500).json({ success: false, error: 'Internal server error while fetching request' });
  }
};

/**
 * Resolve a request with supervisor response
 */
const resolveRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { response, supervisorId = 'supervisor_001', addToKnowledgeBase = true } = req.body;
    
    if (!response) return res.status(400).json({ success: false, error: 'Response is required' });
    
    const request = await HelpRequest.findById(id);
    
    if (!request) return res.status(404).json({ success: false, error: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ success: false, error: 'Request is not pending' });
    
    // Mark request as resolved
    await request.markResolved(response, supervisorId);
    
    let knowledgeEntry = null;
    
    // Add to knowledge base if requested
    if (addToKnowledgeBase) {
      knowledgeEntry = new KnowledgeBase({
        question: request.message,
        answer: response,
        category: request.category,
        source: 'supervisor_response',
        confidence: 0.9
      });
      await knowledgeEntry.save();
      request.knowledgeBaseEntryId = knowledgeEntry._id;
      await request.save();
      logger.info(`Added new knowledge base entry: ${knowledgeEntry._id}`);
    }
    
    logger.info(`Request ${id} resolved by supervisor ${supervisorId}`);
    
    res.status(200).json({
      success: true,
      data: { request, knowledgeEntry },
      message: 'Request resolved successfully'
    });

  } catch (error) {
    logger.error('Error resolving request:', error);
    res.status(500).json({ success: false, error: 'Internal server error while resolving request' });
  }
};

/**
 * Mark a request as unresolved
 */
const unresolveRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const request = await HelpRequest.findById(id);
    
    if (!request) return res.status(404).json({ success: false, error: 'Request not found' });
    if (request.status !== 'pending') return res.status(400).json({ success: false, error: 'Request is not pending' });
    
    await request.markUnresolved();
    
    logger.info(`Request ${id} marked as unresolved. Reason: ${reason || 'No reason provided'}`);
    
    res.status(200).json({ success: true, data: request, message: 'Request marked as unresolved' });

  } catch (error) {
    logger.error('Error marking request as unresolved:', error);
    res.status(500).json({ success: false, error: 'Internal server error while marking request as unresolved' });
  }
};

/**
 * Get supervisor dashboard statistics
 */
const getDashboardStats = async (req, res) => {
  try {
    const pendingCount = await HelpRequest.countDocuments({ status: 'pending' });
    const resolvedCount = await HelpRequest.countDocuments({ status: 'resolved' });
    const unresolvedCount = await HelpRequest.countDocuments({ status: 'unresolved' });
    
    // Recent requests (last 24 hours)
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentRequests = await HelpRequest.countDocuments({ createdAt: { $gte: yesterday } });
    
    // Average resolution time (safe)
    const resolvedRequests = await HelpRequest.find({ status: 'resolved' });
    const avgResolutionTime = resolvedRequests.length > 0
      ? Math.round(resolvedRequests.reduce((sum, req) => {
          const escalated = req.escalatedAt ? req.escalatedAt.getTime() : Date.now();
          const resolved = req.resolvedAt ? req.resolvedAt.getTime() : Date.now();
          return sum + (resolved - escalated);
        }, 0) / resolvedRequests.length / (1000 * 60)) // in minutes
      : 0;
    
    const stats = {
      pendingCount,
      resolvedCount,
      unresolvedCount,
      recentRequests,
      avgResolutionTime,
      totalRequests: pendingCount + resolvedCount + unresolvedCount
    };
    
    res.status(200).json({ success: true, data: stats });

  } catch (error) {
    logger.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Internal server error while fetching dashboard stats' });
  }
};

module.exports = {
  getRequests,
  getRequestById,
  resolveRequest,
  unresolveRequest,
  getDashboardStats
};
