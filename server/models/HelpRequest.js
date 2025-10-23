const mongoose = require('mongoose');

const helpRequestSchema = new mongoose.Schema({
  customerId: {
    type: String,
    required: true,
    index: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'resolved', 'unresolved'],
    default: 'pending',
    index: true
  },
  aiResponse: {
    type: String,
    default: null
  },
  supervisorResponse: {
    type: String,
    default: null
  },
  supervisorId: {
    type: String,
    default: null
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  escalatedAt: {
    type: Date,
    default: Date.now
  },
  knowledgeBaseEntryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'KnowledgeBase',
    default: null
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  category: {
    type: String,
    default: 'general'
  }
}, {
  timestamps: true
});

// Indexes for better query performance
helpRequestSchema.index({ status: 1, escalatedAt: -1 });
helpRequestSchema.index({ customerId: 1, createdAt: -1 });

// Virtual for request age
helpRequestSchema.virtual('age').get(function() {
  return Date.now() - this.escalatedAt.getTime();
});

// Method to mark as resolved
helpRequestSchema.methods.markResolved = function(supervisorResponse, supervisorId) {
  this.status = 'resolved';
  this.supervisorResponse = supervisorResponse;
  this.supervisorId = supervisorId;
  this.resolvedAt = new Date();
  return this.save();
};

// Method to mark as unresolved
helpRequestSchema.methods.markUnresolved = function() {
  this.status = 'unresolved';
  this.resolvedAt = new Date();
  return this.save();
};

// Static method to get requests by status
helpRequestSchema.statics.getByStatus = function(status) {
  return this.find({ status }).sort({ escalatedAt: -1 });
};

// Static method to get pending requests older than specified minutes
helpRequestSchema.statics.getStaleRequests = function(minutes = 30) {
  const cutoffTime = new Date(Date.now() - minutes * 60 * 1000);
  return this.find({ 
    status: 'pending', 
    escalatedAt: { $lt: cutoffTime } 
  });
};

module.exports = mongoose.model('HelpRequest', helpRequestSchema);
