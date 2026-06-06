const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: { type: String, required: true, enum: ['free', 'pro', 'business'] },
  displayName: { type: String, required: true },
  description: String,
  price: {
    monthly: { type: Number, default: 0 },
    annual: { type: Number, default: 0 },
  },
  stripePriceId: {
    monthly: { type: String, default: null },
    annual: { type: String, default: null },
  },
  features: {
    maxAgents: { type: Number, default: 1 },
    maxChatsPerMonth: { type: Number, default: 100 },
    fileUploads: { type: Boolean, default: false },
    analytics: { type: Boolean, default: false },
    advancedAnalytics: { type: Boolean, default: false },
    customBranding: { type: Boolean, default: false },
    apiAccess: { type: Boolean, default: false },
    prioritySupport: { type: Boolean, default: false },
    visitorTracking: { type: Boolean, default: true },
    ticketing: { type: Boolean, default: true },
    emailNotifications: { type: Boolean, default: true },
    widgetCustomization: { type: Boolean, default: false },
    chatbots: { type: Boolean, default: false },
    integrations: { type: Boolean, default: false },
  },
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('Plan', planSchema);
