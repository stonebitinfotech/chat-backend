const Article = require('../models/Article');

exports.getArticles = async (req, res, next) => {
  try {
    const { published } = req.query;
    const query = { company: req.company._id };
    if (published === 'true') query.isPublished = true;

    const articles = await Article.find(query)
      .populate('author', 'name avatar')
      .sort({ category: 1, order: 1, createdAt: -1 });

    const grouped = articles.reduce((acc, a) => {
      if (!acc[a.category]) acc[a.category] = [];
      acc[a.category].push(a);
      return acc;
    }, {});

    res.json({ success: true, data: articles, grouped });
  } catch (error) { next(error); }
};

exports.getArticle = async (req, res, next) => {
  try {
    const article = await Article.findOne({ _id: req.params.id, company: req.company._id })
      .populate('author', 'name avatar');
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });
    res.json({ success: true, data: article });
  } catch (error) { next(error); }
};

exports.createArticle = async (req, res, next) => {
  try {
    const { title, content, excerpt, category, isPublished, order } = req.body;
    const article = await Article.create({
      company: req.company._id,
      author: req.user._id,
      title, content,
      excerpt: excerpt || content.replace(/<[^>]+>/g, '').slice(0, 140),
      category: category || 'General',
      isPublished: isPublished !== false,
      order: order || 0,
    });
    res.status(201).json({ success: true, data: article });
  } catch (error) { next(error); }
};

exports.updateArticle = async (req, res, next) => {
  try {
    const { title, content, excerpt, category, isPublished, order } = req.body;
    const updates = { title, content, category, isPublished, order };
    if (content) updates.excerpt = excerpt || content.replace(/<[^>]+>/g, '').slice(0, 140);
    if (isPublished === true && !req.body.publishedAt) updates.publishedAt = new Date();

    const article = await Article.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      updates,
      { new: true, runValidators: true }
    );
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });
    res.json({ success: true, data: article });
  } catch (error) { next(error); }
};

exports.deleteArticle = async (req, res, next) => {
  try {
    const article = await Article.findOneAndDelete({ _id: req.params.id, company: req.company._id });
    if (!article) return res.status(404).json({ success: false, message: 'Article not found.' });
    res.json({ success: true, message: 'Article deleted.' });
  } catch (error) { next(error); }
};

// Public widget endpoint
exports.getPublicArticles = async (req, res, next) => {
  try {
    const { companyId } = req.query;
    const Company = require('../models/Company');
    const company = await Company.findOne({ companyId });
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });

    const articles = await Article.find({ company: company._id, isPublished: true })
      .select('title excerpt category views createdAt order')
      .sort({ category: 1, order: 1, createdAt: -1 });

    const grouped = articles.reduce((acc, a) => {
      if (!acc[a.category]) acc[a.category] = [];
      acc[a.category].push(a);
      return acc;
    }, {});

    res.json({ success: true, data: articles, grouped });
  } catch (error) { next(error); }
};

exports.getPublicArticle = async (req, res, next) => {
  try {
    const article = await Article.findById(req.params.id).select('-company');
    if (!article || !article.isPublished) return res.status(404).json({ success: false, message: 'Not found.' });
    await Article.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    res.json({ success: true, data: article });
  } catch (error) { next(error); }
};
