const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  sender: {
    type: { type: String, enum: ['visitor', 'agent', 'bot', 'system'], required: true },
    id: { type: mongoose.Schema.Types.ObjectId, refPath: 'sender.model' },
    model: { type: String, enum: ['Visitor', 'User'] },
    name: { type: String },
    avatar: { type: String },
  },
  content: { type: String, default: null },
  type: { type: String, enum: ['text', 'image', 'file', 'audio', 'video', 'system'], default: 'text' },
  attachments: [{
    name: String,
    url: String,
    mimeType: String,
    size: Number,
  }],
  readBy: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, readAt: Date }],
  isRead: { type: Boolean, default: false },
  readAt: { type: Date, default: null },
  isDeleted: { type: Boolean, default: false },
  deletedAt: { type: Date, default: null },
  metadata: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

messageSchema.index({ conversation: 1, createdAt: 1 });
messageSchema.index({ company: 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema);
