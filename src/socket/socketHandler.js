const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Visitor = require('../models/Visitor');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Company = require('../models/Company');

const initializeSocket = (io) => {
  const agentSockets = new Map();
  const visitorSockets = new Map();

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const visitorId = socket.handshake.auth?.visitorId;
      const companyId = socket.handshake.auth?.companyId;

      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).populate('company');
        if (!user || !user.isActive) return next(new Error('Authentication failed'));
        socket.user = user;
        socket.isAgent = true;
      } else if (visitorId && companyId) {
        const company = await Company.findOne({ companyId });
        if (!company) return next(new Error('Company not found'));
        socket.visitorId = visitorId;
        socket.companyId = companyId;
        socket.company = company;
        socket.isVisitor = true;
      } else {
        return next(new Error('Authentication required'));
      }
      next();
    } catch (err) {
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', async (socket) => {
    if (socket.isAgent) {
      await handleAgentConnection(socket, io, agentSockets);
    } else if (socket.isVisitor) {
      await handleVisitorConnection(socket, io, visitorSockets);
    }
  });

  const handleAgentConnection = async (socket, io, agentSockets) => {
    const user = socket.user;

    if (!user.company) {
      socket.emit('error', { message: 'No company associated with this account.' });
      socket.disconnect(true);
      return;
    }

    const companyId = user.company._id.toString();

    agentSockets.set(user._id.toString(), socket.id);

    await User.findByIdAndUpdate(user._id, { isOnline: true, lastSeen: new Date() });
    socket.join(`company_${companyId}`);
    io.to(`company_${companyId}`).emit('agent:online', { agentId: user._id, agent: { name: user.name, avatar: user.avatar || null } });
    io.to(`visitors_${companyId}`).emit('agent:online', { agentId: user._id, agent: { name: user.name, avatar: user.avatar || null } });

    socket.on('conversation:join', async (conversationId) => {
      const conv = await Conversation.findOne({ _id: conversationId, company: companyId });
      if (conv) {
        socket.join(`conversation_${conversationId}`);
        socket.currentConversation = conversationId;
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      socket.leave(`conversation_${conversationId}`);
    });

    socket.on('typing:start', ({ conversationId }) => {
      socket.to(`conversation_${conversationId}`).emit('typing:agent', { conversationId, typing: true, agentId: user._id, agentName: user.name });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      socket.to(`conversation_${conversationId}`).emit('typing:agent', { conversationId, typing: false, agentId: user._id });
    });

    socket.on('message:read', async ({ conversationId }) => {
      await Message.updateMany(
        { conversation: conversationId, 'sender.type': 'visitor', isRead: false },
        { isRead: true, readAt: new Date() }
      );
      await Conversation.findByIdAndUpdate(conversationId, { 'unreadCount.agent': 0 });
      socket.to(`conversation_${conversationId}`).emit('message:read', { conversationId });
    });

    socket.on('disconnect', async () => {
      agentSockets.delete(user._id.toString());
      await User.findByIdAndUpdate(user._id, { isOnline: false, lastSeen: new Date() });
      io.to(`company_${companyId}`).emit('agent:offline', { agentId: user._id });
      io.to(`visitors_${companyId}`).emit('agent:offline', { agentId: user._id });
    });
  };

  const handleVisitorConnection = async (socket, io, visitorSockets) => {
    const { visitorId, company } = socket;
    const companyMongoId = company._id.toString();

    let visitor = await Visitor.findOne({ company: company._id, visitorId });
    if (!visitor) {
      visitor = await Visitor.create({ company: company._id, visitorId, isOnline: true, socketId: socket.id });
    } else {
      visitor.isOnline = true;
      visitor.socketId = socket.id;
      visitor.lastSeen = new Date();
      await visitor.save();
    }

    visitorSockets.set(visitor._id.toString(), socket.id);
    socket.visitorMongoId = visitor._id;

    socket.join(`visitor_${visitor._id}`);
    socket.join(`visitors_${companyMongoId}`);

    io.to(`company_${companyMongoId}`).emit('visitor:online', {
      visitorId: visitor._id,
      name: visitor.name,
      currentPage: visitor.currentPage,
    });

    socket.on('visitor:pageview', async ({ page, title }) => {
      await Visitor.findByIdAndUpdate(visitor._id, {
        currentPage: page,
        lastSeen: new Date(),
        $push: { pageHistory: { url: page, title, visitedAt: new Date() } },
      });

      io.to(`company_${companyMongoId}`).emit('visitor:pageview', {
        visitorId: visitor._id,
        page,
        title,
      });
    });

    socket.on('conversation:join', (conversationId) => {
      socket.join(`conversation_${conversationId}`);
    });

    socket.on('typing:start', ({ conversationId }) => {
      socket.to(`conversation_${conversationId}`).emit('typing:visitor', { conversationId, typing: true });
      io.to(`company_${companyMongoId}`).emit('typing:visitor', { conversationId, typing: true });
    });

    socket.on('typing:stop', ({ conversationId }) => {
      socket.to(`conversation_${conversationId}`).emit('typing:visitor', { conversationId, typing: false });
      io.to(`company_${companyMongoId}`).emit('typing:visitor', { conversationId, typing: false });
    });

    socket.on('disconnect', async () => {
      visitorSockets.delete(visitor._id.toString());
      await Visitor.findByIdAndUpdate(visitor._id, {
        isOnline: false,
        socketId: null,
        lastSeen: new Date(),
      });
      io.to(`company_${companyMongoId}`).emit('visitor:offline', { visitorId: visitor._id });
    });
  };
};

module.exports = initializeSocket;
