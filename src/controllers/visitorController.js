const Visitor = require('../models/Visitor');
const Conversation = require('../models/Conversation');

exports.getVisitors = async (req, res, next) => {
  try {
    const { online, page = 1, limit = 20, search } = req.query;
    const query = { company: req.company._id };
    if (online === 'true') query.isOnline = true;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const visitors = await Visitor.find(query)
      .sort({ lastSeen: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Visitor.countDocuments(query);

    res.json({
      success: true,
      data: visitors,
      pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    next(error);
  }
};

exports.getVisitor = async (req, res, next) => {
  try {
    const visitor = await Visitor.findOne({ _id: req.params.id, company: req.company._id });
    if (!visitor) return res.status(404).json({ success: false, message: 'Visitor not found.' });

    const conversations = await Conversation.find({ visitor: visitor._id })
      .populate('assignedTo', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({ success: true, data: { visitor, conversations } });
  } catch (error) {
    next(error);
  }
};

exports.addNote = async (req, res, next) => {
  try {
    const { content } = req.body;
    const visitor = await Visitor.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { $push: { notes: { content, addedBy: req.user._id, addedAt: new Date() } } },
      { new: true }
    );
    if (!visitor) return res.status(404).json({ success: false, message: 'Visitor not found.' });
    res.json({ success: true, data: visitor });
  } catch (error) {
    next(error);
  }
};

exports.banVisitor = async (req, res, next) => {
  try {
    const visitor = await Visitor.findOneAndUpdate(
      { _id: req.params.id, company: req.company._id },
      { isBanned: true },
      { new: true }
    );
    if (!visitor) return res.status(404).json({ success: false, message: 'Visitor not found.' });
    res.json({ success: true, data: visitor });
  } catch (error) {
    next(error);
  }
};
