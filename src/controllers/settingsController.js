const Company = require('../models/Company');
const path = require('path');

async function makeSlug(baseName, excludeId) {
  const base = baseName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'company';
  let slug = base; let i = 1;
  while (await Company.findOne({ portalSlug: slug, _id: { $ne: excludeId } })) { slug = `${base}-${i++}`; }
  return slug;
}

exports.getSettings = async (req, res, next) => {
  try {
    const company = await Company.findById(req.company._id).populate('owner', 'name email');
    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

exports.updateCompanySettings = async (req, res, next) => {
  try {
    const { name, website, industry, notificationEmail, portalSlug } = req.body;
    let slugValue;
    if (portalSlug && portalSlug.trim()) {
      slugValue = portalSlug.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const existing = await Company.findOne({ portalSlug: slugValue, _id: { $ne: req.company._id } });
      if (existing) return res.status(400).json({ success: false, message: 'This portal URL is already taken. Please choose a different one.' });
    } else if (name) {
      slugValue = await makeSlug(name, req.company._id);
    }
    const updates = { name, website, industry, notificationEmail: notificationEmail || null, ...(slugValue ? { portalSlug: slugValue } : {}) };

    if (req.file) {
      updates.logo = `/uploads/${req.company._id}/${req.file.filename}`;
    }

    const company = await Company.findByIdAndUpdate(req.company._id, updates, { new: true, runValidators: true });
    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

exports.updateWidgetSettings = async (req, res, next) => {
  try {
    const {
      position, color, welcomeMessage, offlineMessage, awayMessage,
      showAgentPhotos, soundEnabled, launcher,
      font, paddingBottom, paddingSide,
    } = req.body;

    const widgetFields = {
      'widget.position': position,
      'widget.color': color,
      'widget.welcomeMessage': welcomeMessage,
      'widget.offlineMessage': offlineMessage,
      'widget.awayMessage': awayMessage,
      'widget.showAgentPhotos': showAgentPhotos === 'true' || showAgentPhotos === true,
      'widget.soundEnabled': soundEnabled === 'true' || soundEnabled === true,
      'widget.launcher': launcher,
      'widget.font': font,
      'widget.paddingBottom': parseInt(paddingBottom) || 20,
      'widget.paddingSide': parseInt(paddingSide) || 20,
    };

    if (req.file) {
      widgetFields['widget.chatImage'] = `/uploads/${req.company._id}/${req.file.filename}`;
    }

    const company = await Company.findByIdAndUpdate(req.company._id, { $set: widgetFields }, { new: true });
    res.json({ success: true, data: company });
  } catch (error) {
    next(error);
  }
};

exports.getWidgetScript = async (req, res, next) => {
  try {
    const companyId = req.company.companyId;
    const scriptUrl = `${process.env.WIDGET_URL || 'http://localhost:5000'}/widget.js`;
    const snippet = `<script src="${scriptUrl}" data-company-id="${companyId}" async></script>`;
    res.json({ success: true, data: { snippet, companyId, scriptUrl } });
  } catch (error) {
    next(error);
  }
};
