const router = require('express').Router({ mergeParams: true });
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const Company = require('../models/Company');
const Ticket = require('../models/Ticket');
const portalAuth = require('../middleware/portalAuth');
const emailService = require('../services/emailService');

function generatePassword(len = 10) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789@#!';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

async function findCompany(slugOrId) {
  return (
    (await Company.findOne({ portalSlug: slugOrId, isActive: true })) ||
    (await Company.findOne({ companyId: slugOrId, isActive: true }))
  );
}

// â”€â”€ Public: company info â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.get('/info', async (req, res) => {
  try {
    // Support both slug and legacy companyId (UUID) lookups
    let company = await Company.findOne({ portalSlug: req.params.companyId, isActive: true })
      .select('name logo widget portalSlug');
    if (!company) {
      company = await Company.findOne({ companyId: req.params.companyId, isActive: true })
        .select('name logo widget portalSlug');
    }
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });
    res.json({
      success: true,
      data: {
        name: company.name,
        logo: company.logo || null,
        color: company.widget?.color || '#ea4e00',
        slug: company.portalSlug,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Public: check email â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/auth/check', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) return res.status(400).json({ success: false, message: 'Email is required.' });

    const company = await findCompany(req.params.companyId);
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });

    const customer = await Customer.findOne({ company: company._id, email: email.toLowerCase().trim() });
    res.json({ success: true, data: { exists: !!customer } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Public: register â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/auth/register', async (req, res) => {
  try {
    const { email, name } = req.body;
    if (!email || !email.trim()) return res.status(400).json({ success: false, message: 'Email is required.' });

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });

    const company = await findCompany(req.params.companyId);
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });

    const existing = await Customer.findOne({ company: company._id, email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ success: false, message: 'This email is already registered. Please login instead.' });

    const password = generatePassword();
    const passwordHash = await bcrypt.hash(password, 10);
    const customerName = (name && name.trim()) ? name.trim() : email.split('@')[0];

    await Customer.create({ company: company._id, email: email.toLowerCase().trim(), name: customerName, passwordHash });

    await emailService.sendCustomerWelcomeEmail(email, customerName, password, company.name, company.portalSlug || company.companyId);

    res.json({ success: true, message: 'Account created! Your password has been sent to your email address.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Public: login â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required.' });

    const company = await findCompany(req.params.companyId);
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });

    const customer = await Customer.findOne({ company: company._id, email: email.toLowerCase().trim() });
    if (!customer) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    if (!customer.isActive) return res.status(401).json({ success: false, message: 'Your account has been deactivated. Please contact support.' });

    const isMatch = await customer.comparePassword(password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const token = jwt.sign(
      { id: customer._id, type: 'customer', portalSlug: req.params.companyId },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      data: {
        token,
        customer: { id: customer._id, name: customer.name, email: customer.email },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Public: forgot password â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !email.trim()) return res.status(400).json({ success: false, message: 'Email is required.' });

    const company = await findCompany(req.params.companyId);
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });

    const customer = await Customer.findOne({ company: company._id, email: email.toLowerCase().trim() });
    // Always respond success to prevent email enumeration
    if (!customer) {
      return res.json({ success: true, message: 'If this email is registered, you will receive a new password shortly.' });
    }

    const newPassword = generatePassword();
    customer.passwordHash = await bcrypt.hash(newPassword, 10);
    await customer.save();

    await emailService.sendCustomerForgotPasswordEmail(email, customer.name, newPassword, company.name, company.portalSlug || company.companyId);

    res.json({ success: true, message: 'A new password has been sent to your email address.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Protected: tickets list â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.get('/tickets', portalAuth, async (req, res) => {
  try {
    const tickets = await Ticket.find({ company: req.company._id, email: req.customer.email })
      .sort({ updatedAt: -1 })
      .select('ticketNumber subject status priority createdAt updatedAt replies');
    res.json({ success: true, data: tickets });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Protected: create ticket â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/tickets', portalAuth, async (req, res) => {
  try {
    const { subject, description, priority } = req.body;
    if (!subject || !subject.trim()) return res.status(400).json({ success: false, message: 'Subject is required.' });
    if (!description || !description.trim()) return res.status(400).json({ success: false, message: 'Description is required.' });

    const MAX_OPEN_TICKETS = 3;
    const openCount = await Ticket.countDocuments({
      company: req.company._id,
      email: req.customer.email,
      status: { $in: ['open', 'pending', 'in_progress'] },
    });

    if (openCount >= MAX_OPEN_TICKETS) {
      return res.status(400).json({
        success: false,
        message: `You have reached the maximum of ${MAX_OPEN_TICKETS} open tickets. Please wait for one to be resolved before creating a new one.`,
      });
    }

    const ticket = await Ticket.create({
      company: req.company._id,
      name: req.customer.name,
      email: req.customer.email,
      subject: subject.trim(),
      description: description.trim(),
      priority: priority || 'medium',
      source: 'portal',
      status: 'open',
    });

    // Notify company admin/agents via socket
    const io = req.app.get('io');
    if (io) io.to(`company_${req.company._id}`).emit('ticket:new', ticket);

    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Protected: get ticket detail â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.get('/tickets/:ticketId', portalAuth, async (req, res) => {
  try {
    const ticket = await Ticket.findOne({
      _id: req.params.ticketId,
      company: req.company._id,
      email: req.customer.email,
    });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    res.json({ success: true, data: ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// â”€â”€ Protected: reply to ticket â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
router.post('/tickets/:ticketId/reply', portalAuth, async (req, res) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) return res.status(400).json({ success: false, message: 'Reply content is required.' });

    const ticket = await Ticket.findOne({
      _id: req.params.ticketId,
      company: req.company._id,
      email: req.customer.email,
    });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    if (ticket.status === 'closed') return res.status(400).json({ success: false, message: 'This ticket is closed and cannot be replied to.' });

    ticket.replies.push({
      content: content.trim(),
      authorName: req.customer.name,
      authorType: 'customer',
      isInternal: false,
    });

    if (ticket.status === 'pending') ticket.status = 'open';
    await ticket.save();

    // Notify company agents via socket
    const io = req.app.get('io');
    if (io) io.to(`company_${req.company._id}`).emit('ticket:reply', { ticketId: ticket._id, reply: ticket.replies[ticket.replies.length - 1] });

    res.json({ success: true, data: ticket });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
