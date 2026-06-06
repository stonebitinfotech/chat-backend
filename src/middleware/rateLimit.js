const rateLimit = require('express-rate-limit');

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV === 'development',
  });

const authLimiter = createLimiter(15 * 60 * 1000, 20, 'Too many auth attempts, try again in 15 minutes.');
const apiLimiter = createLimiter(60 * 1000, 100, 'Too many requests, slow down.');
const widgetLimiter = createLimiter(60 * 1000, 60, 'Widget rate limit exceeded.');
const uploadLimiter = createLimiter(60 * 1000, 10, 'Upload rate limit exceeded.');

module.exports = { authLimiter, apiLimiter, widgetLimiter, uploadLimiter };
