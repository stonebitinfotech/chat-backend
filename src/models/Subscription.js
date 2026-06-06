const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, unique: true },
  plan: { type: String, enum: ['free', 'pro', 'business'], default: 'free' },
  status: { type: String, enum: ['active', 'past_due', 'canceled', 'trialing', 'incomplete'], default: 'active' },
  billingCycle: { type: String, enum: ['monthly', 'annual'], default: 'monthly' },
  stripeSubscriptionId: { type: String, default: null },
  stripeCustomerId: { type: String, default: null },
  currentPeriodStart: { type: Date, default: Date.now },
  currentPeriodEnd: { type: Date, default: () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
  cancelAtPeriodEnd: { type: Boolean, default: false },
  canceledAt: { type: Date, default: null },
  trialEnd: { type: Date, default: null },
  invoices: [{
    stripeInvoiceId: String,
    amount: Number,
    currency: { type: String, default: 'usd' },
    status: String,
    paidAt: Date,
    invoiceUrl: String,
    invoicePdf: String,
  }],
}, { timestamps: true });

module.exports = mongoose.model('Subscription', subscriptionSchema);
