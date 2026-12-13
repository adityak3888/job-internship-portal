const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError } = require('./errorMiddleware');

const resolveUser = async (req) => {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;

  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    throw new AppError(401, 'Your session is invalid or has expired. Please log in again.');
  }

  // Load the user on every request so suspensions and role changes apply immediately.
  const user = await User.findById(payload.id);
  if (!user) throw new AppError(401, 'This account no longer exists');
  if (!user.isActive) throw new AppError(403, 'This account has been suspended');
  if (user.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
    throw new AppError(401, 'Your password changed. Please log in again.');
  }
  return user;
};

const protect = async (req, res, next) => {
  const user = await resolveUser(req);
  if (!user) throw new AppError(401, 'Please log in to continue');
  req.user = user;
  next();
};

// For public routes that show extra detail to a signed-in owner or admin.
const optionalAuth = async (req, res, next) => {
  try {
    req.user = await resolveUser(req);
  } catch (err) {
    if (!err.status) throw err;
    req.user = null;
  }
  next();
};

module.exports = { protect, optionalAuth };
