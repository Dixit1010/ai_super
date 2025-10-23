// routes/knowledgeRoutes.js
const express = require('express');
const router = express.Router();
const KnowledgeBase = require('../models/KnowledgeBase');
const logger = require('../utils/logger');

// Get all knowledge base entries
router.get('/', async (req, res) => {
  try {
    const { category, search, limit = 50, page = 1, sortBy = 'usageCount', sortOrder = 'desc' } = req.query;
    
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
    logger.error('Error fetching knowledge base entries:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get knowledge base statistics
router.get('/stats', async (req, res) => {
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
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Get specific knowledge base entry by ID
router.get('/:id', async (req, res) => {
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
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Update knowledge base entry
router.put('/:id', async (req, res) => {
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
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Delete (deactivate) knowledge base entry
router.delete('/:id', async (req, res) => {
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
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

// Add new KB entry manually
router.post('/', async (req, res) => {
  try {
    const { question, answer, category } = req.body;
    if (!question || !answer) {
      return res.status(400).json({ success: false, error: 'question and answer required' });
    }

    const kbEntry = new KnowledgeBase({ question, answer, category });
    await kbEntry.save();

    res.status(201).json({ success: true, data: kbEntry });
  } catch (error) {
    logger.error('Error creating KB entry:', error);
    res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

module.exports = router;
