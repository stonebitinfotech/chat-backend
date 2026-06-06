const Company = require('../models/Company');
const path = require('path');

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
    const { name, website, industry } = req.body;
    const updates = { name, website, industry };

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
    const { position, color, welcomeMessage, offlineMessage, awayMessage, showAgentPhotos, soundEnabled, launcher } = req.body;
    const company = await Company.findByIdAndUpdate(
      req.company._id,
      { widget: { position, color, welcomeMessage, offlineMessage, awayMessage, showAgentPhotos, soundEnabled, launcher } },
      { new: true }
    );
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
