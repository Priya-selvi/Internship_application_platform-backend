// Auth middleware
const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');

const auth = (req, _res, next) => {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if (!token) throw new ApiError(401, 'Unauthorized');
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    throw new ApiError(401, 'Invalid token');
  }
};

const requireRole = (...allowed) => (req, _res, next) => {
  if (!req.user || !allowed.includes(req.user.role)) throw new ApiError(403, 'Forbidden');
  next();
};

module.exports = { auth, requireRole };
