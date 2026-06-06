const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Ticket = require('../models/Ticket');
const Visitor = require('../models/Visitor');
const User = require('../models/User');

const getDateRange = (period) => {
  const now = new Date();
  const ranges = {
    today: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    week: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
    month: new Date(now.getFullYear(), now.getMonth(), 1),
    year: new Date(now.getFullYear(), 0, 1),
  };
  return ranges[period] || ranges.month;
};

exports.getOverview = async (req, res, next) => {
  try {
    const companyId = req.company._id;
    const { period = 'month' } = req.query;
    const from = getDateRange(period);

    const [
      totalChats, activeChats, closedChats, newChats,
      totalTickets, openTickets, closedTickets,
      totalVisitors, onlineVisitors,
      avgResponseTimeResult,
    ] = await Promise.all([
      Conversation.countDocuments({ company: companyId, createdAt: { $gte: from } }),
      Conversation.countDocuments({ company: companyId, status: 'active' }),
      Conversation.countDocuments({ company: companyId, status: 'closed', updatedAt: { $gte: from } }),
      Conversation.countDocuments({ company: companyId, status: 'new' }),
      Ticket.countDocuments({ company: companyId, createdAt: { $gte: from } }),
      Ticket.countDocuments({ company: companyId, status: { $in: ['open', 'pending'] } }),
      Ticket.countDocuments({ company: companyId, status: 'closed', updatedAt: { $gte: from } }),
      Visitor.countDocuments({ company: companyId }),
      Visitor.countDocuments({ company: companyId, isOnline: true }),
      Conversation.aggregate([
        { $match: { company: companyId, firstResponseTime: { $ne: null }, createdAt: { $gte: from } } },
        { $group: { _id: null, avg: { $avg: '$firstResponseTime' } } },
      ]),
    ]);

    const avgResponseTime = avgResponseTimeResult[0]?.avg || 0;

    res.json({
      success: true,
      data: {
        chats: { total: totalChats, active: activeChats, closed: closedChats, new: newChats },
        tickets: { total: totalTickets, open: openTickets, closed: closedTickets },
        visitors: { total: totalVisitors, online: onlineVisitors },
        avgResponseTime: Math.round(avgResponseTime),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getChatStats = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;
    const from = getDateRange(period);
    const companyId = req.company._id;

    const dailyChats = await Conversation.aggregate([
      { $match: { company: companyId, createdAt: { $gte: from } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const chatsByStatus = await Conversation.aggregate([
      { $match: { company: companyId, createdAt: { $gte: from } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    res.json({ success: true, data: { dailyChats, chatsByStatus } });
  } catch (error) {
    next(error);
  }
};

exports.getAgentPerformance = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;
    const from = getDateRange(period);
    const companyId = req.company._id;

    const agentStats = await Conversation.aggregate([
      { $match: { company: companyId, assignedTo: { $ne: null }, createdAt: { $gte: from } } },
      {
        $group: {
          _id: '$assignedTo',
          totalChats: { $sum: 1 },
          closedChats: { $sum: { $cond: [{ $eq: ['$status', 'closed'] }, 1, 0] } },
          avgResponseTime: { $avg: '$firstResponseTime' },
        },
      },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'agent' } },
      { $unwind: '$agent' },
      { $project: { 'agent.name': 1, 'agent.avatar': 1, 'agent.isOnline': 1, totalChats: 1, closedChats: 1, avgResponseTime: 1 } },
      { $sort: { totalChats: -1 } },
    ]);

    res.json({ success: true, data: agentStats });
  } catch (error) {
    next(error);
  }
};

exports.getVisitorStats = async (req, res, next) => {
  try {
    const companyId = req.company._id;
    const { period = 'month' } = req.query;
    const from = getDateRange(period);

    const [byCountry, byDevice, byBrowser, daily] = await Promise.all([
      Visitor.aggregate([
        { $match: { company: companyId, createdAt: { $gte: from } } },
        { $group: { _id: '$location.country', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Visitor.aggregate([
        { $match: { company: companyId, createdAt: { $gte: from } } },
        { $group: { _id: '$device.device', count: { $sum: 1 } } },
      ]),
      Visitor.aggregate([
        { $match: { company: companyId, createdAt: { $gte: from } } },
        { $group: { _id: '$device.browser', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      Visitor.aggregate([
        { $match: { company: companyId, createdAt: { $gte: from } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    res.json({ success: true, data: { byCountry, byDevice, byBrowser, daily } });
  } catch (error) {
    next(error);
  }
};
