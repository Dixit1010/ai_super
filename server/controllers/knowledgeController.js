const KnowledgeBase = require('../models/KnowledgeBase');
const logger = require('../utils/logger');

/**
 * Get all knowledge base entries
 */
const getKnowledgeEntries = async (req, res) => {
  try {
    const { 
      category, 
      search, 
      limit = 50, 
      page = 1, 
      sortBy = 'usageCount', 
      sortOrder = 'desc' 
    } = req.query;
    
    let query = { isActive: true };
    
    if (category) {
      query.category = category;
    }
    
    let knowledgeEntries;
    
    if (search) {
      // Use text search
      knowledgeEntries = await KnowledgeBase.search(search, category);
    } else {
      // Regular query with sorting
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
      
      const skip = (parseInt(page) - 1) * parseInt(limit);
      
      knowledgeEntries = await KnowledgeBase.find(query)
        .sort(sortOptions)
        .limit(parseInt(limit))
        .skip(skip);
    }
    
    const total = await KnowledgeBase.countDocuments(query);
    
    res.status(200).json({
      success: true,
      data: {
        entries: knowledgeEntries,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / parseInt(limit)),
          total,
          limit: parseInt(limit)
        }
      }
    });

  } catch (error) {
    logger.error('Error fetching knowledge entries:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while fetching knowledge entries'
    });
  }
};

/**
 * Get a specific knowledge base entry by ID
 */
const getKnowledgeEntryById = async (req, res) => {
  try {
    const { id } = req.params;
    
    const entry = await KnowledgeBase.findById(id);
    
    if (!entry) {
      return res.status(404).json({
        success: false,
        error: 'Knowledge base entry not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: entry
    });

  } catch (error) {
    logger.error('Error fetching knowledge entry:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while fetching knowledge entry'
    });
  }
};

/**
 * Create a new knowledge base entry
 */
const createKnowledgeEntry = async (req, res) => {
  try {
    const { question, answer, category = 'general', tags = [], confidence = 0.8 } = req.body;
    
    if (!question || !answer) {
      return res.status(400).json({
        success: false,
        error: 'Question and answer are required'
      });
    }
    
    // Check for duplicate questions
    const existingEntry = await KnowledgeBase.findOne({ 
      question: { $regex: new RegExp(question, 'i') },
      isActive: true 
    });
    
    if (existingEntry) {
      return res.status(409).json({
        success: false,
        error: 'A similar question already exists in the knowledge base'
      });
    }
    
    const knowledgeEntry = new KnowledgeBase({
      question: question.trim(),
      answer: answer.trim(),
      category,
      tags,
      confidence,
      source: 'manual'
    });
    
    await knowledgeEntry.save();
    
    logger.info(`Created new knowledge base entry: ${knowledgeEntry._id}`);
    
    res.status(201).json({
      success: true,
      data: knowledgeEntry,
      message: 'Knowledge base entry created successfully'
    });

  } catch (error) {
    logger.error('Error creating knowledge entry:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while creating knowledge entry'
    });
  }
};

/**
 * Update a knowledge base entry
 */
const updateKnowledgeEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { question, answer, category, tags, confidence, isActive } = req.body;
    
    const entry = await KnowledgeBase.findById(id);
    
    if (!entry) {
      return res.status(404).json({
        success: false,
        error: 'Knowledge base entry not found'
      });
    }
    
    // Update fields if provided
    if (question !== undefined) entry.question = question.trim();
    if (answer !== undefined) entry.answer = answer.trim();
    if (category !== undefined) entry.category = category;
    if (tags !== undefined) entry.tags = tags;
    if (confidence !== undefined) entry.confidence = confidence;
    if (isActive !== undefined) entry.isActive = isActive;
    
    await entry.save();
    
    logger.info(`Updated knowledge base entry: ${id}`);
    
    res.status(200).json({
      success: true,
      data: entry,
      message: 'Knowledge base entry updated successfully'
    });

  } catch (error) {
    logger.error('Error updating knowledge entry:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while updating knowledge entry'
    });
  }
};

/**
 * Delete (deactivate) a knowledge base entry
 */
const deleteKnowledgeEntry = async (req, res) => {
  try {
    const { id } = req.params;
    
    const entry = await KnowledgeBase.findById(id);
    
    if (!entry) {
      return res.status(404).json({
        success: false,
        error: 'Knowledge base entry not found'
      });
    }
    
    // Soft delete by setting isActive to false
    entry.isActive = false;
    await entry.save();
    
    logger.info(`Deactivated knowledge base entry: ${id}`);
    
    res.status(200).json({
      success: true,
      message: 'Knowledge base entry deactivated successfully'
    });

  } catch (error) {
    logger.error('Error deleting knowledge entry:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while deleting knowledge entry'
    });
  }
};

/**
 * Get knowledge base statistics
 */
const getKnowledgeStats = async (req, res) => {
  try {
    const totalEntries = await KnowledgeBase.countDocuments({ isActive: true });
    const entriesByCategory = await KnowledgeBase.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);
    
    const popularEntries = await KnowledgeBase.getPopular(5);
    
    const totalUsage = await KnowledgeBase.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, totalUsage: { $sum: '$usageCount' } } }
    ]);
    
    const stats = {
      totalEntries,
      entriesByCategory,
      popularEntries,
      totalUsage: totalUsage[0]?.totalUsage || 0
    };
    
    res.status(200).json({
      success: true,
      data: stats
    });

  } catch (error) {
    logger.error('Error fetching knowledge stats:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error while fetching knowledge stats'
    });
  }
};

module.exports = {
  getKnowledgeEntries,
  getKnowledgeEntryById,
  createKnowledgeEntry,
  updateKnowledgeEntry,
  deleteKnowledgeEntry,
  getKnowledgeStats
};
