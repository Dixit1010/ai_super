const mongoose = require('mongoose');

const knowledgeBaseSchema = new mongoose.Schema({
  question: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  answer: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    default: 'general',
    index: true
  },
  keywords: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    default: 0.8
  },
  usageCount: {
    type: Number,
    default: 0
  },
  lastUsed: {
    type: Date,
    default: Date.now
  },
  source: {
    type: String,
    enum: ['manual', 'supervisor_response', 'ai_generated'],
    default: 'supervisor_response'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  relatedQuestions: [{
    type: String,
    trim: true
  }]
}, {
  timestamps: true
});

// Indexes for better search performance
knowledgeBaseSchema.index({ question: 'text', answer: 'text', keywords: 'text' });
knowledgeBaseSchema.index({ category: 1, isActive: 1 });
knowledgeBaseSchema.index({ usageCount: -1 });

// Method to increment usage count
knowledgeBaseSchema.methods.incrementUsage = function() {
  this.usageCount += 1;
  this.lastUsed = new Date();
  return this.save();
};

// Method to add related question
knowledgeBaseSchema.methods.addRelatedQuestion = function(question) {
  if (!this.relatedQuestions.includes(question)) {
    this.relatedQuestions.push(question);
  }
  return this.save();
};

// Static method to search knowledge base
knowledgeBaseSchema.statics.search = function(query, category = null) {
  const searchQuery = {
    isActive: true,
    $text: { $search: query }
  };
  
  if (category) {
    searchQuery.category = category;
  }
  
  return this.find(searchQuery, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' }, usageCount: -1 });
};

// Static method to get popular entries
knowledgeBaseSchema.statics.getPopular = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ usageCount: -1, lastUsed: -1 })
    .limit(limit);
};

// Static method to get by category
knowledgeBaseSchema.statics.getByCategory = function(category) {
  return this.find({ category, isActive: true })
    .sort({ usageCount: -1 });
};

// Pre-save middleware to extract keywords
knowledgeBaseSchema.pre('save', function(next) {
  if (this.isModified('question') || this.isModified('answer')) {
    // Simple keyword extraction (can be enhanced with NLP)
    const text = `${this.question} ${this.answer}`.toLowerCase();
    const words = text.match(/\b\w+\b/g) || [];
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should'];
    this.keywords = [...new Set(words.filter(word => 
      word.length > 2 && !stopWords.includes(word)
    ))].slice(0, 10); // Limit to 10 keywords
  }
  next();
});

module.exports = mongoose.model('KnowledgeBase', knowledgeBaseSchema);
