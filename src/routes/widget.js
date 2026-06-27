const router = require('express').Router();
const path = require('path');
const multer = require('multer');
const Company = require('../models/Company');
const Visitor = require('../models/Visitor');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const { widgetLimiter } = require('../middleware/rateLimit');
const { sendNewChatEmail, sendNewMessageEmail } = require('../services/emailService');

const fs = require('fs');

async function notifyAdmin(company, visitor, content, isNewConversation) {
  const toEmail = company.notificationEmail || null;
  const send = isNewConversation ? sendNewChatEmail : sendNewMessageEmail;
  if (toEmail) {
    send(toEmail, company.name, visitor, content, company.name).catch(() => {});
  } else {
    const admin = await User.findOne({ company: company._id, role: 'admin' }).select('name email');
    if (admin && admin.email) {
      send(admin.email, admin.name, visitor, content, company.name).catch(() => {});
    }
  }
}

// Image-only upload for widget (JPG, PNG, WebP · max 10 MB · max 5 images)
// Uses promise-based destination lookup (multer diskStorage supports async via cb)
const widgetStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    Conversation.findById(req.params.conversationId).populate('company')
      .then(conversation => {
        if (!conversation) return cb(new Error('Conversation not found'));
        const dir = path.join(__dirname, '..', '..', 'uploads', String(conversation.company._id));
        fs.mkdirSync(dir, { recursive: true });
        req._widgetCompanyId = String(conversation.company._id);
        cb(null, dir);
      })
      .catch(err => cb(err));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, Date.now() + '_' + Math.random().toString(36).substr(2, 6) + ext);
  },
});
const widgetImageUpload = multer({
  storage: widgetStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG and WebP images are allowed.'));
  },
});

// widget.js lives inside the backend at public/widget.js
const WIDGET_FILE = path.resolve(__dirname, '..', '..', 'public', 'widget.js');

const getIO = (req) => req.app.get('io');

// CORS headers for all widget routes (allow any origin)
router.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

router.get('/widget.js', (req, res) => {
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(WIDGET_FILE, (err) => {
    if (err) {
      console.error('[Widget] Failed to serve widget.js:', err.message, '| Path:', WIDGET_FILE);
      res.status(404).send('// widget.js not found');
    }
  });
});

router.post('/api/widget/init', widgetLimiter, async (req, res) => {
  try {
    const { companyId, visitorId, name, email, page, referrer, device, location } = req.body;

    if (!companyId || !visitorId) {
      return res.status(400).json({ success: false, message: 'companyId and visitorId are required.' });
    }

    const company = await Company.findOne({ companyId, isActive: true });
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });

    let visitor = await Visitor.findOne({ company: company._id, visitorId });
    if (!visitor) {
      visitor = await Visitor.create({
        company: company._id,
        visitorId,
        name: name || 'Anonymous',
        email: email || null,
        currentPage: page,
        referrer,
        device: device || {},
        location: location || {},
        isOnline: true,
        totalVisits: 1,
      });
    } else {
      visitor.currentPage = page;
      visitor.lastSeen = new Date();
      visitor.isOnline = true;
      visitor.totalVisits += 1;
      if (name && name !== 'Anonymous') visitor.name = name;
      if (email) visitor.email = email;
      await visitor.save();
    }

    const User = require('../models/User');
    const agents = await User.find({ company: company._id, isOnline: true, isSuspended: false }).select('name avatar');
    const firstAgent = agents[0];

    // Find the visitor's most recent conversation (any status)
    const recentConv = await Conversation.findOne({ company: company._id, visitor: visitor._id })
      .sort({ updatedAt: -1 })
      .select('_id status assignedTo')
      .populate('assignedTo', 'name avatar isOnline');

    let conversation = null;
    if (recentConv) {
      conversation = {
        _id: recentConv._id,
        status: recentConv.status,
        assignedAgent: recentConv.assignedTo ? {
          name: recentConv.assignedTo.name,
          avatar: recentConv.assignedTo.avatar || null,
          isOnline: recentConv.assignedTo.isOnline,
        } : null,
      };
    }

    res.json({
      success: true,
      data: {
        visitorId: visitor._id,
        companyId: company.companyId,
        widget: company.widget,
        isOnline: agents.length > 0,
        agentCount: agents.length,
        agent: firstAgent ? { name: firstAgent.name, avatar: firstAgent.avatar || null } : null,
        conversation,
      },
    });
  } catch (error) {
    console.error('[Widget] Init error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/api/widget/conversation', widgetLimiter, async (req, res) => {
  try {
    const { companyId, visitorId, name, email, message } = req.body;

    if (!companyId || !visitorId) {
      return res.status(400).json({ success: false, message: 'companyId and visitorId are required.' });
    }

    const company = await Company.findOne({ companyId });
    if (!company) return res.status(404).json({ success: false, message: 'Company not found.' });

    let visitor = await Visitor.findOne({ company: company._id, visitorId });
    if (!visitor) {
      visitor = await Visitor.create({
        company: company._id,
        visitorId,
        name: name || 'Anonymous',
        email: email || null,
        isOnline: true,
        totalVisits: 1,
      });
    } else {
      if (name && name !== 'Anonymous') visitor.name = name;
      if (email) visitor.email = email;
      await visitor.save();
    }

    let conversation = await Conversation.findOne({
      company: company._id,
      visitor: visitor._id,
      status: { $in: ['new', 'assigned', 'active'] },
    });

    let isNewConversation = false;
    if (!conversation) {
      conversation = await Conversation.create({
        company: company._id,
        visitor: visitor._id,
        status: 'new',
      });
      visitor.totalChats += 1;
      await visitor.save();
      isNewConversation = true;
    }

    const msg = await Message.create({
      conversation: conversation._id,
      company: company._id,
      sender: { type: 'visitor', id: visitor._id, model: 'Visitor', name: visitor.name },
      content: message,
      type: 'text',
    });

    await Conversation.findByIdAndUpdate(conversation._id, {
      'lastMessage.content': message,
      'lastMessage.sender': 'visitor',
      'lastMessage.sentAt': new Date(),
      $inc: { 'unreadCount.agent': 1 },
    });

    const io = getIO(req);
    if (io) {
      io.to(`company_${company._id}`).emit('conversation:new', { conversation, visitor, message: msg });
      io.to(`conversation_${conversation._id}`).emit('message:new', msg);
    }

    notifyAdmin(company, visitor, message, isNewConversation).catch(() => {});

    res.json({ success: true, data: { conversationId: conversation._id, message: msg } });
  } catch (error) {
    console.error('[Widget] Conversation error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/api/widget/messages/:conversationId', async (req, res) => {
  try {
    const User = require('../models/User');
    const conversation = await Conversation.findById(req.params.conversationId).select('status assignedTo');
    const messages = await Message.find({ conversation: req.params.conversationId, isDeleted: { $ne: true } })
      .sort({ createdAt: 1 })
      .limit(100);

    let assignedAgent = null;
    if (conversation?.assignedTo) {
      const agent = await User.findById(conversation.assignedTo).select('name avatar isOnline');
      if (agent) assignedAgent = { name: agent.name, avatar: agent.avatar || null, isOnline: agent.isOnline };
    }

    res.json({ success: true, data: messages, status: conversation ? conversation.status : null, assignedAgent });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/api/widget/messages/:conversationId', widgetLimiter, widgetImageUpload.array('files', 5), async (req, res) => {
  try {
    const { content, visitorId } = req.body;

    const conversation = await Conversation.findById(req.params.conversationId).populate('company');
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });
    if (conversation.status === 'closed') return res.status(400).json({ success: false, message: 'Chat is closed.' });

    const visitor = await Visitor.findOne({ visitorId, company: conversation.company._id });
    if (!visitor) return res.status(403).json({ success: false, message: 'Unauthorized.' });

    const companyDir = req._widgetCompanyId || String(conversation.company._id);
    const attachments = req.files?.map(f => ({
      name: f.originalname,
      url: `/uploads/${companyDir}/${f.filename}`,
      mimeType: f.mimetype,
      size: f.size,
    })) || [];

    const message = await Message.create({
      conversation: conversation._id,
      company: conversation.company._id,
      sender: { type: 'visitor', id: visitor._id, model: 'Visitor', name: visitor.name },
      content: content || null,
      type: attachments.length > 0 ? 'file' : 'text',
      attachments,
    });

    await Conversation.findByIdAndUpdate(conversation._id, {
      'lastMessage.content': content || 'Attachment',
      'lastMessage.sender': 'visitor',
      'lastMessage.sentAt': new Date(),
      $inc: { 'unreadCount.agent': 1 },
    });

    const io = getIO(req);
    if (io) {
      io.to(`company_${conversation.company._id}`).emit('message:new', { conversationId: conversation._id, message });
      io.to(`conversation_${conversation._id}`).emit('message:new', message);
    }

    notifyAdmin(conversation.company, visitor, content, false).catch(() => {});

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    console.error('[Widget] Message error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
