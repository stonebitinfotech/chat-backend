const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const Company = require('../models/Company');

module.exports = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Not authorized. No token.' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.type !== 'customer') {
      return res.status(401).json({ success: false, message: 'Invalid token type.' });
    }

    const customer = await Customer.findById(decoded.id);
    if (!customer || !customer.isActive) {
      return res.status(401).json({ success: false, message: 'Account not found or inactive.' });
    }

    let company = await Company.findOne({ portalSlug: req.params.companyId });
    if (!company) company = await Company.findOne({ companyId: req.params.companyId });
    if (!company) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }

    if (customer.company.toString() !== company._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    req.customer = customer;
    req.company = company;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};
