const mongoose = require('mongoose');

const ticketSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  ticketNumber: { type: String, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  subject: { type: String, required: true },
  description: { type: String, required: true },
  status: { type: String, enum: ['open', 'pending', 'in_progress', 'closed'], default: 'open' },
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', default: null },
  visitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Visitor', default: null },
  replies: [{
    content: String,
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    authorName: String,
    authorType: { type: String, enum: ['agent', 'customer'], default: 'agent' },
    isInternal: { type: Boolean, default: false },
    attachments: [{ name: String, url: String, mimeType: String, size: Number }],
    createdAt: { type: Date, default: Date.now },
  }],
  attachments: [{ name: String, url: String, mimeType: String, size: Number }],
  tags: [String],
  resolvedAt: { type: Date, default: null },
  closedAt: { type: Date, default: null },
  firstResponseAt: { type: Date, default: null },
  source: { type: String, enum: ['widget', 'email', 'manual', 'api', 'portal'], default: 'widget' },
}, { timestamps: true });

ticketSchema.pre('save', async function (next) {
  if (!this.ticketNumber) {
    const count = await this.constructor.countDocuments({ company: this.company });
    this.ticketNumber = `TKT-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

ticketSchema.index({ company: 1, status: 1 });
ticketSchema.index({ company: 1, email: 1 });

module.exports = mongoose.model('Ticket', ticketSchema);
