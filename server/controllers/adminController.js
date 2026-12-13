const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const { AppError } = require('../middleware/errorMiddleware');
const { removeJobAndApplications } = require('./jobController');

const getStats = async (req, res) => {
  const [candidates, employers, jobs, openJobs, applications] = await Promise.all([
    User.countDocuments({ role: 'candidate' }),
    User.countDocuments({ role: 'employer' }),
    Job.countDocuments(),
    Job.countDocuments({ status: 'open', isHidden: false, ownerSuspended: false }),
    Application.countDocuments(),
  ]);
  res.json({ stats: { candidates, employers, jobs, openJobs, applications } });
};

const listUsers = async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 }).limit(500);
  res.json({ users });
};

const findManageableUser = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new AppError(404, 'User not found');
  if (user.role === 'admin') throw new AppError(403, 'Admin accounts cannot be changed here');
  return user;
};

const setUserStatus = async (req, res) => {
  if (typeof req.body?.isActive !== 'boolean') throw new AppError(400, 'isActive must be true or false');
  const user = await findManageableUser(req.params.id);
  user.isActive = req.body.isActive;
  await user.save();
  // A suspended employer's listings leave the public board until reinstated.
  if (user.role === 'employer') await Job.updateMany({ employer: user._id }, { ownerSuspended: !user.isActive });
  res.json({ user });
};

const deleteUser = async (req, res) => {
  const user = await findManageableUser(req.params.id);
  if (user.role === 'employer') {
    const jobs = await Job.find({ employer: user._id });
    for (const job of jobs) await removeJobAndApplications(job);
  } else {
    await Application.deleteMany({ candidate: user._id });
  }
  await Notification.deleteMany({ user: user._id });
  await user.deleteOne();
  res.json({ message: 'User deleted' });
};

const listAllJobs = async (req, res) => {
  const jobs = await Job.find().sort({ createdAt: -1 }).limit(500);
  res.json({ jobs });
};

const setJobHidden = async (req, res) => {
  if (typeof req.body?.isHidden !== 'boolean') throw new AppError(400, 'isHidden must be true or false');
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError(404, 'Job not found');
  job.isHidden = req.body.isHidden;
  await job.save();
  await Notification.create({
    user: job.employer,
    message: `An administrator ${job.isHidden ? 'hid' : 'restored'} your job "${job.title}".`,
    link: '/employer/dashboard',
  });
  res.json({ job });
};

const removeJob = async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError(404, 'Job not found');
  await removeJobAndApplications(job);
  res.json({ message: 'Job deleted' });
};

module.exports = { getStats, listUsers, setUserStatus, deleteUser, listAllJobs, setJobHidden, removeJob };
