const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Job = require('../models/Job');
const { AppError } = require('../middleware/errorMiddleware');

const signToken = (user) =>
  jwt.sign({ id: user._id.toString() }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const str = (value) => (typeof value === 'string' ? value.trim() : '');
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// bcrypt only reads the first 72 bytes, so longer passwords are rejected.
const checkPassword = (password) => {
  if (typeof password !== 'string' || password.length < 8) {
    throw new AppError(400, 'Password must be at least 8 characters');
  }
  if (Buffer.byteLength(password) > 72) throw new AppError(400, 'Password must be 72 bytes or fewer');
};

const checkUrl = (value, label) => {
  if (value && !/^https?:\/\/\S+$/i.test(value)) {
    throw new AppError(400, `${label} must start with http:// or https://`);
  }
};

const register = async (req, res) => {
  const { name, email, password, role, companyName } = req.body || {};
  if (!str(name) || !str(email)) throw new AppError(400, 'Name and email are required');
  checkPassword(password);
  // Admin accounts can never be created through the public API.
  if (role && !['candidate', 'employer'].includes(role)) {
    throw new AppError(400, 'Role must be candidate or employer');
  }
  if (role === 'employer' && !str(companyName)) throw new AppError(400, 'Company name is required');

  const user = await User.create({
    name: str(name),
    email: str(email),
    password,
    role: role || 'candidate',
    company: role === 'employer' ? { name: str(companyName) } : undefined,
  });
  res.status(201).json({ token: signToken(user), user });
};

const login = async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  const password = req.body?.password;
  if (!email || typeof password !== 'string' || !password) {
    throw new AppError(400, 'Email and password are required');
  }
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.matchPassword(password))) throw new AppError(401, 'Incorrect email or password');
  if (!user.isActive) throw new AppError(403, 'This account has been suspended');
  res.json({ token: signToken(user), user });
};

const getMe = async (req, res) => res.json({ user: req.user });

const updateProfile = async (req, res) => {
  const { user } = req;
  const body = req.body || {};
  if (body.name !== undefined) user.name = str(body.name);

  if (user.role === 'candidate' && body.profile) {
    const p = body.profile;
    for (const key of ['headline', 'phone', 'location', 'bio', 'education', 'experience', 'resumeUrl', 'portfolioUrl']) {
      if (p[key] !== undefined) user.profile[key] = str(p[key]);
    }
    checkUrl(user.profile.resumeUrl, 'Resume link');
    checkUrl(user.profile.portfolioUrl, 'Portfolio link');
    if (Array.isArray(p.skills)) user.profile.skills = p.skills.map(str).filter(Boolean).slice(0, 30);
  }

  let companyRenamed = false;
  if (user.role === 'employer' && body.company) {
    const c = body.company;
    for (const key of ['name', 'website', 'location', 'industry', 'size', 'description']) {
      if (c[key] !== undefined) user.company[key] = str(c[key]);
    }
    if (!user.company.name) throw new AppError(400, 'Company name is required');
    checkUrl(user.company.website, 'Website');
    companyRenamed = user.isModified('company.name');
  }

  await user.save();
  if (companyRenamed) await Job.updateMany({ employer: user._id }, { companyName: user.company.name });
  res.json({ user });
};

const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  checkPassword(newPassword);
  const user = await User.findById(req.user._id).select('+password');
  if (typeof currentPassword !== 'string' || !(await user.matchPassword(currentPassword))) {
    throw new AppError(400, 'Current password is incorrect');
  }
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated', token: signToken(user) });
};

const forgotPassword = async (req, res) => {
  const email = str(req.body?.email).toLowerCase();
  if (!email) throw new AppError(400, 'Email is required');

  // Same response whether or not the account exists, so emails cannot be discovered.
  const response = { message: 'If an account exists for that email, a reset link has been created.' };
  const user = await User.findOne({ email });
  if (user && user.isActive) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashToken(token);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    // No email provider is bundled. Connect one here before going live.
    if (process.env.NODE_ENV === 'development') {
      const base = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0];
      response.devResetUrl = `${base}/forgot-password?token=${token}`;
      console.log(`Password reset link for ${email}: ${response.devResetUrl}`);
    }
  }
  res.json(response);
};

const resetPassword = async (req, res) => {
  const { token, password } = req.body || {};
  if (!str(token)) throw new AppError(400, 'Reset token is required');
  checkPassword(password);
  const user = await User.findOne({
    resetPasswordToken: hashToken(str(token)),
    resetPasswordExpires: { $gt: new Date() },
  });
  if (!user) throw new AppError(400, 'This reset link is invalid or has expired');
  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  res.json({ message: 'Password reset. You can now log in.' });
};

module.exports = { register, login, getMe, updateProfile, changePassword, forgotPassword, resetPassword };
