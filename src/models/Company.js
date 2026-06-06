const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const companySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  companyId: { type: String, unique: true, default: () => uuidv4() },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  plan: { type: String, enum: ['free', 'pro', 'business'], default: 'free' },
  logo: { type: String, default: null },
  website: { type: String, default: null },
  industry: { type: String, default: null },
  isActive: { type: Boolean, default: true },
  notificationEmail: { type: String, default: null },
  portalSlug: { type: String, unique: true, sparse: true, lowercase: true },
  widget: {
    position: { type: String, enum: ['bottom-right', 'bottom-left'], default: 'bottom-right' },
    color: { type: String, default: '#ea4e00' },
    welcomeMessage: { type: String, default: 'Hi! How can we help you today?' },
    offlineMessage: { type: String, default: "We're currently offline. Leave us a message and we'll get back to you." },
    awayMessage: { type: String, default: "We'll be right with you!" },
    showAgentPhotos: { type: Boolean, default: true },
    soundEnabled: { type: Boolean, default: true },
    launcher: { type: String, enum: ['chat', 'question', 'message'], default: 'chat' },
    chatImage: { type: String, default: null },
    font: { type: String, default: 'Poppins, sans-serif' },
    paddingBottom: { type: Number, default: 20 },
    paddingSide: { type: Number, default: 20 },
  },
  limits: {
    maxAgents: { type: Number, default: 1 },
    maxChatsPerMonth: { type: Number, default: 100 },
    currentMonthChats: { type: Number, default: 0 },
    resetDate: { type: Date, default: () => new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1) },
  },
  subscription: { type: mongoose.Schema.Types.ObjectId, ref: 'Subscription' },
  stripeCustomerId: { type: String, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Company', companySchema);
