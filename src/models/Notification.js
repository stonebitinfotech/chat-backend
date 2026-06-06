const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['new_chat', 'new_message', 'chat_assigned', 'chat_closed', 'new_ticket', 'ticket_updated', 'ticket_replied', 'agent_joined'],
    required: true,
  },
  title: String,
  message: String,
  data: { type: mongoose.Schema.Types.Mixed, default: null },
  isRead: { type: Boolean, default: false },
  readAt: { type: Date, default: null },
  link: { type: String, default: null },
}, { timestamps: true });

notificationSchema.index({ recipient: 1, isRead: 1 });
notificationSchema.index({ company: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
