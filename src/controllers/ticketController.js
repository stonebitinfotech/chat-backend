const Ticket = require('../models/Ticket');
const User = require('../models/User');
const emailService = require('../services/emailService');
const Notification = require('../models/Notification');

exports.getTickets = async (req, res, next) => {
  try {
    const { status, priority, assignedTo, page = 1, limit = 20 } = req.query;
    const query = { company: req.company._id };
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assignedTo) query.assignedTo = assignedTo === 'me' ? req.user._id : assignedTo;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const tickets = await Ticket.find(query)
      .populate('assignedTo', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Ticket.countDocuments(query);

    res.json({
      success: true,
      data: tickets,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    next(error);
  }
};

exports.getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findOne({ _id: req.params.id, company: req.company._id })
      .populate('assignedTo', 'name avatar email')
      .populate('replies.author', 'name avatar');
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    res.json({ success: true, data: ticket });
  } catch (error) {
    next(error);
  }
};

exports.createTicket = async (req, res, next) => {
  try {
    const { name, email, subject, description, priority = 'medium', source = 'manual' } = req.body;
    const ticket = await Ticket.create({
      company: req.company._id,
      name, email, subject, description, priority, source,
    });

    await emailService.sendTicketCreatedEmail(email, name, ticket.ticketNumber, subject);

    const agents = await User.find({ company: req.company._id, isActive: true, isSuspended: false });
    const notifications = agents.map(agent => ({
      company: req.company._id,
      recipient: agent._id,
      type: 'new_ticket',
      title: 'New Ticket',
      message: `New ticket #${ticket.ticketNumber}: ${subject}`,
      data: { ticketId: ticket._id },
    }));
    await Notification.insertMany(notifications);

    const io = req.app.get('io');
    io.to(`company_${req.company._id}`).emit('ticket:new', ticket);

    res.status(201).json({ success: true, data: ticket });
  } catch (error) {
    next(error);
  }
};

exports.updateTicket = async (req, res, next) => {
  try {
    const { status, priority, assignedTo, tags } = req.body;
    const ticket = await Ticket.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { status, priority, assignedTo, tags, ...(status === 'closed' ? { closedAt: new Date() } : {}) },
      { new: true }
    ).populate('assignedTo', 'name avatar');

    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });

    await emailService.sendTicketUpdatedEmail(ticket.email, ticket.name, ticket.ticketNumber, status || ticket.status);

    res.json({ success: true, data: ticket });
  } catch (error) {
    next(error);
  }
};

exports.replyToTicket = async (req, res, next) => {
  try {
    const { content, isInternal = false } = req.body;
    const attachments = req.files?.map(f => ({
      name: f.originalname,
      url: `/uploads/${req.company._id}/${f.filename}`,
      mimeType: f.mimetype,
      size: f.size,
    })) || [];

    const ticket = await Ticket.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      {
        $push: {
          replies: {
            content,
            author: req.user._id,
            authorName: req.user.name,
            isInternal,
            attachments,
            createdAt: new Date(),
          },
        },
        ...(ticket?.firstResponseAt ? {} : { firstResponseAt: new Date() }),
        status: 'in_progress',
      },
      { new: true }
    ).populate('assignedTo replies.author', 'name avatar');

    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });

    if (!isInternal) {
      await emailService.sendTicketReplyEmail(ticket.email, ticket.name, ticket.ticketNumber, content);
    }

    res.json({ success: true, data: ticket });
  } catch (error) {
    next(error);
  }
};

exports.deleteTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findOneAndDelete({ _id: req.params.id, company: req.company._id });
    if (!ticket) return res.status(404).json({ success: false, message: 'Ticket not found.' });
    res.json({ success: true, message: 'Ticket deleted.' });
  } catch (error) {
    next(error);
  }
};
