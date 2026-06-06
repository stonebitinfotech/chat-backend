const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  name: { type: String, default: 'Anonymous' },
  email: { type: String, default: null, lowercase: true },
  visitorId: { type: String, required: true },
  isOnline: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now },
  currentPage: { type: String, default: null },
  pageHistory: [{ url: String, title: String, visitedAt: { type: Date, default: Date.now } }],
  location: {
    country: { type: String, default: null },
    city: { type: String, default: null },
    region: { type: String, default: null },
    timezone: { type: String, default: null },
    ip: { type: String, default: null },
  },
  device: {
    browser: { type: String, default: null },
    browserVersion: { type: String, default: null },
    os: { type: String, default: null },
    osVersion: { type: String, default: null },
    device: { type: String, enum: ['desktop', 'tablet', 'mobile'], default: 'desktop' },
    language: { type: String, default: null },
    screenResolution: { type: String, default: null },
  },
  referrer: { type: String, default: null },
  utm: {
    source: { type: String, default: null },
    medium: { type: String, default: null },
    campaign: { type: String, default: null },
  },
  totalChats: { type: Number, default: 0 },
  totalVisits: { type: Number, default: 0 },
  notes: [{ content: String, addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, addedAt: { type: Date, default: Date.now } }],
  tags: [String],
  socketId: { type: String, default: null },
}, { timestamps: true });

visitorSchema.index({ company: 1, visitorId: 1 }, { unique: true });
visitorSchema.index({ company: 1, isOnline: 1 });

module.exports = mongoose.model('Visitor', visitorSchema);
