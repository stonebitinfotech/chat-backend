const User = require('../models/User');
const Company = require('../models/Company');
const emailService = require('../services/emailService');
const crypto = require('crypto');

exports.getAgents = async (req, res, next) => {
  try {
    const agents = await User.find({ company: req.company._id }).select('-password');
    res.json({ success: true, count: agents.length, data: agents });
  } catch (error) {
    next(error);
  }
};

exports.getAgent = async (req, res, next) => {
  try {
    const agent = await User.findOne({ _id: req.params.id, company: req.company._id });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found.' });
    res.json({ success: true, data: agent });
  } catch (error) {
    next(error);
  }
};

exports.inviteAgent = async (req, res, next) => {
  try {
    const { name, email, role = 'agent' } = req.body;
    const company = req.company;

    const agents = await User.countDocuments({ company: company._id });
    const limits = { free: 1, pro: 5, business: Infinity };
    if (agents >= (limits[company.plan] || 1)) {
      return res.status(403).json({ success: false, message: `Your ${company.plan} plan allows max ${limits[company.plan]} agents. Upgrade to add more.` });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ success: false, message: 'Email already registered.' });

    const tempPassword = crypto.randomBytes(8).toString('hex');
    const agent = await User.create({
      name,
      email,
      password: tempPassword,
      role,
      company: company._id,
    });

    await emailService.sendAgentInviteEmail(email, name, company.name, tempPassword);

    res.status(201).json({ success: true, data: agent });
  } catch (error) {
    next(error);
  }
};

exports.updateAgent = async (req, res, next) => {
  try {
    const { name, role, isActive, isSuspended } = req.body;

    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot update your own agent record here.' });
    }

    const agent = await User.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { name, role, isActive, isSuspended },
      { new: true, runValidators: true }
    );

    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found.' });
    res.json({ success: true, data: agent });
  } catch (error) {
    next(error);
  }
};

exports.suspendAgent = async (req, res, next) => {
  try {
    const agent = await User.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { isSuspended: true, isOnline: false },
      { new: true }
    );
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found.' });
    res.json({ success: true, message: 'Agent suspended.', data: agent });
  } catch (error) {
    next(error);
  }
};

exports.activateAgent = async (req, res, next) => {
  try {
    const agent = await User.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { isSuspended: false },
      { new: true }
    );
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found.' });
    res.json({ success: true, message: 'Agent activated.', data: agent });
  } catch (error) {
    next(error);
  }
};

exports.removeAgent = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot remove yourself.' });
    }
    const agent = await User.findOneAndDelete({ _id: req.params.id, company: req.company._id });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found.' });
    res.json({ success: true, message: 'Agent removed.' });
  } catch (error) {
    next(error);
  }
};
