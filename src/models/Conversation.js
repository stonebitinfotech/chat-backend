const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  visitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Visitor', required: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['new', 'assigned', 'active', 'closed'], default: 'new' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'low' },
  channel: { type: String, enum: ['widget', 'email', 'api'], default: 'widget' },
  subject: { type: String, default: null },
  lastMessage: {
    content: { type: String, default: null },
    sender: { type: String, enum: ['visitor', 'agent', 'bot'], default: null },
    sentAt: { type: Date, default: null },
  },
  unreadCount: {
    agent: { type: Number, default: 0 },
    visitor: { type: Number, default: 0 },
  },
  tags: [String],
  internalNotes: [{
    content: String,
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  }],
  firstResponseTime: { type: Number, default: null },
  resolvedAt: { type: Date, default: null },
  closedAt: { type: Date, default: null },
  closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  transferredFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  isTyping: {
    agent: { type: Boolean, default: false },
    visitor: { type: Boolean, default: false },
  },
}, { timestamps: true });

conversationSchema.index({ company: 1, status: 1 });
conversationSchema.index({ company: 1, visitor: 1 });
conversationSchema.index({ company: 1, assignedTo: 1 });

module.exports = mongoose.model('Conversation', conversationSchema);
