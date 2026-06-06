const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Visitor = require('../models/Visitor');
const User = require('../models/User');
const Notification = require('../models/Notification');
const emailService = require('../services/emailService');

exports.getConversations = async (req, res, next) => {
  try {
    const { status, assignedTo, page = 1, limit = 20, search } = req.query;
    const query = { company: req.company._id };
    if (status) query.status = status;
    // Agents can only see conversations assigned to them
    if (req.user.role === 'agent') {
      query.assignedTo = req.user._id;
    } else if (assignedTo) {
      query.assignedTo = assignedTo === 'me' ? req.user._id : assignedTo;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const conversations = await Conversation.find(query)
      .populate('visitor', 'name email isOnline location device currentPage')
      .populate('assignedTo', 'name avatar isOnline')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Conversation.countDocuments(query);

    res.json({
      success: true,
      data: conversations,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    next(error);
  }
};

exports.getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({ _id: req.params.id, company: req.company._id })
      .populate('visitor')
      .populate('assignedTo', 'name avatar isOnline email')
      .populate('internalNotes.author', 'name avatar');

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    if (req.user.role === 'agent' && conversation.assignedTo?._id?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'This conversation is not assigned to you.' });
    }

    await Conversation.findByIdAndUpdate(req.params.id, { 'unreadCount.agent': 0 });

    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

exports.assignConversation = async (req, res, next) => {
  try {
    const { agentId } = req.body;
    const agent = await User.findOne({ _id: agentId, company: req.company._id });
    if (!agent) return res.status(404).json({ success: false, message: 'Agent not found.' });

    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { assignedTo: agentId, status: 'assigned' },
      { new: true }
    ).populate('visitor assignedTo');

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const io = req.app.get('io');
    io.to(`company_${req.company._id}`).emit('conversation:assigned', { conversation, agentId });
    io.to(`conversation_${conversation._id}`).emit('conversation:assigned', {
      agentId,
      agent: { name: agent.name, avatar: agent.avatar || null, isOnline: agent.isOnline },
    });

    await Notification.create({
      company: req.company._id,
      recipient: agentId,
      type: 'chat_assigned',
      title: 'Chat Assigned',
      message: `A chat has been assigned to you.`,
      data: { conversationId: conversation._id },
    });

    await emailService.sendChatAssignedEmail(agent.email, agent.name, conversation.visitor?.name || 'Visitor');

    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

exports.closeConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { status: 'closed', closedAt: new Date(), closedBy: req.user._id },
      { new: true }
    ).populate('visitor assignedTo');

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const io = req.app.get('io');
    io.to(`company_${req.company._id}`).emit('conversation:closed', { conversationId: conversation._id });

    const visitorSocketId = conversation.visitor?.socketId;
    if (visitorSocketId) {
      io.to(visitorSocketId).emit('chat:closed', { message: 'Chat was closed by an agent.' });
    }

    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

exports.reopenConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { status: 'active', closedAt: null, closedBy: null },
      { new: true }
    ).populate('visitor assignedTo');

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

exports.addInternalNote = async (req, res, next) => {
  try {
    const { content } = req.body;
    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { $push: { internalNotes: { content, author: req.user._id, createdAt: new Date() } } },
      { new: true }
    ).populate('internalNotes.author', 'name avatar');

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

exports.transferConversation = async (req, res, next) => {
  try {
    const { agentId } = req.body;
    const conversation = await Conversation.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { assignedTo: agentId, transferredFrom: req.user._id },
      { new: true }
    ).populate('visitor assignedTo');

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    const io = req.app.get('io');
    io.to(`company_${req.company._id}`).emit('conversation:transferred', { conversation });

    res.json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};
