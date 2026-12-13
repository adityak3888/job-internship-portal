const router = require('express').Router();
const c = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { AppError } = require('../middleware/errorMiddleware');

// Small in-memory limiter to slow password guessing. Use a shared store if you run several instances.
const hits = new Map();
const limit = (max, windowMs) => (req, res, next) => {
  const now = Date.now();
  if (hits.size > 10000) hits.clear();
  const key = `${req.ip}:${req.path}`;
  const entry = hits.get(key);
  if (!entry || now > entry.reset) hits.set(key, { count: 1, reset: now + windowMs });
  else if (++entry.count > max) return next(new AppError(429, 'Too many attempts. Try again in a few minutes.'));
  return next();
};

const guard = limit(20, 15 * 60 * 1000);

router.post('/register', guard, c.register);
router.post('/login', guard, c.login);
router.post('/forgot-password', guard, c.forgotPassword);
router.post('/reset-password', guard, c.resetPassword);
router.get('/me', protect, c.getMe);
router.put('/profile', protect, c.updateProfile);
router.put('/password', protect, c.changePassword);

module.exports = router;
