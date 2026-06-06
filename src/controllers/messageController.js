const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const path = require('path');

exports.getMessages = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const conversation = await Conversation.findOne({ _id: req.params.conversationId, company: req.company._id });
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    if (req.user.role === 'agent' && conversation.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'This conversation is not assigned to you.' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const messages = await Message.find({ conversation: req.params.conversationId })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Message.countDocuments({ conversation: req.params.conversationId });

    res.json({
      success: true,
      data: messages,
      pagination: { total, page: parseInt(page), limit: parseInt(limit) },
    });
  } catch (error) {
    next(error);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { content, type = 'text' } = req.body;
    const conversation = await Conversation.findOne({ _id: req.params.conversationId, company: req.company._id })
      .populate('visitor');

    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    if (conversation.status === 'closed') return res.status(400).json({ success: false, message: 'Cannot send to closed conversation.' });
    if (req.user.role === 'agent' && conversation.assignedTo?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only send messages in conversations assigned to you.' });
    }

    const attachments = req.files?.map(f => ({
      name: f.originalname,
      url: `/uploads/${req.company._id}/${f.filename}`,
      mimeType: f.mimetype,
      size: f.size,
    })) || [];

    const message = await Message.create({
      conversation: conversation._id,
      company: req.company._id,
      sender: {
        type: 'agent',
        id: req.user._id,
        model: 'User',
        name: req.user.name,
        avatar: req.user.avatar,
      },
      content,
      type: attachments.length > 0 ? 'file' : type,
      attachments,
    });

    const now = new Date();
    if (!conversation.firstResponseTime && conversation.createdAt) {
      const firstResponseTime = Math.floor((now - conversation.createdAt) / 1000);
      await Conversation.findByIdAndUpdate(conversation._id, {
        status: 'active',
        firstResponseTime,
        'lastMessage.content': content || (attachments[0]?.name || 'Attachment'),
        'lastMessage.sender': 'agent',
        'lastMessage.sentAt': now,
        $inc: { 'unreadCount.visitor': 1 },
      });
    } else {
      await Conversation.findByIdAndUpdate(conversation._id, {
        status: 'active',
        'lastMessage.content': content || (attachments[0]?.name || 'Attachment'),
        'lastMessage.sender': 'agent',
        'lastMessage.sentAt': now,
        $inc: { 'unreadCount.visitor': 1 },
      });
    }

    const io = req.app.get('io');
    io.to(`conversation_${conversation._id}`).emit('message:new', message);
    io.to(`company_${req.company._id}`).emit('message:new', { conversationId: conversation._id, message });

    const visitorSocketId = conversation.visitor?.socketId;
    if (visitorSocketId) {
      io.to(visitorSocketId).emit('message:new', message);
    }

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    await Message.updateMany(
      { conversation: req.params.conversationId, 'sender.type': 'visitor', isRead: false },
      { isRead: true, readAt: new Date(), $push: { readBy: { user: req.user._id, readAt: new Date() } } }
    );
    await Conversation.findByIdAndUpdate(req.params.conversationId, { 'unreadCount.agent': 0 });
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};
