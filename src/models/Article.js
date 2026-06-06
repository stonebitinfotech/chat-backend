const mongoose = require('mongoose');

const articleSchema = new mongoose.Schema({
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
  title: { type: String, required: true, trim: true },
  content: { type: String, required: true },
  excerpt: { type: String, default: '' },
  category: { type: String, required: true, trim: true, default: 'General' },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  isPublished: { type: Boolean, default: true },
  publishedAt: { type: Date, default: Date.now },
  views: { type: Number, default: 0 },
  order: { type: Number, default: 0 },
}, { timestamps: true });

articleSchema.index({ company: 1, isPublished: 1 });
articleSchema.index({ company: 1, category: 1 });

module.exports = mongoose.model('Article', articleSchema);
