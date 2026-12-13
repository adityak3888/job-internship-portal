const Job = require('../models/Job');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const { AppError } = require('../middleware/errorMiddleware');

const FIELDS = ['title', 'description', 'type', 'workMode', 'location', 'salary', 'openings', 'deadline', 'status'];

// Only copy fields an employer may set; never employer, companyName or isHidden.
const pickJobFields = (body = {}) => {
  const data = {};
  for (const key of FIELDS) if (body[key] !== undefined) data[key] = body[key];
  if (data.deadline === '') data.deadline = null;
  if (Array.isArray(body.skills)) {
    data.skills = body.skills.map((s) => String(s).trim()).filter(Boolean).slice(0, 30);
  }
  return data;
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const queryString = (value) => (typeof value === 'string' ? value.trim().slice(0, 100) : '');

// Deadlines are stored as midnight UTC of the chosen date and stay open for that whole day.
const startOfToday = () => new Date(new Date().setUTCHours(0, 0, 0, 0));

const listJobs = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 50);

  const and = [{ $or: [{ deadline: null }, { deadline: { $gte: startOfToday() } }] }];
  const q = queryString(req.query.q);
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    and.push({ $or: [{ title: rx }, { companyName: rx }, { skills: rx }, { description: rx }] });
  }
  const location = queryString(req.query.location);
  if (location) and.push({ location: new RegExp(escapeRegex(location), 'i') });

  const filter = { status: 'open', isHidden: false, ownerSuspended: false, $and: and };
  if (Job.JOB_TYPES.includes(req.query.type)) filter.type = req.query.type;
  if (Job.WORK_MODES.includes(req.query.workMode)) filter.workMode = req.query.workMode;

  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Job.countDocuments(filter),
  ]);
  res.json({ jobs, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
};

const listMyJobs = async (req, res) => {
  const jobs = await Job.find({ employer: req.user._id }).sort({ createdAt: -1 }).lean();
  const counts = await Application.aggregate([
    { $match: { employer: req.user._id, status: { $ne: 'withdrawn' } } },
    { $group: { _id: '$job', count: { $sum: 1 } } },
  ]);
  const byJob = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({ jobs: jobs.map((j) => ({ ...j, applicantCount: byJob.get(String(j._id)) || 0 })) });
};

const getJob = async (req, res) => {
  const job = await Job.findById(req.params.id).populate('employer', 'company');
  if (!job) throw new AppError(404, 'Job not found');

  const { user } = req;
  const isOwner = Boolean(user && job.employer && job.employer._id.equals(user._id));
  const isAdmin = user?.role === 'admin';
  const myApplication =
    user?.role === 'candidate'
      ? await Application.findOne({ job: job._id, candidate: user._id }).select('status createdAt')
      : null;

  if ((job.isHidden || job.ownerSuspended) && !isOwner && !isAdmin) throw new AppError(404, 'Job not found');
  const expired = Boolean(job.deadline && job.deadline < startOfToday());
  res.json({ job, isOwner, expired, myApplication });
};

const createJob = async (req, res) => {
  const data = pickJobFields(req.body);
  if (data.deadline && new Date(data.deadline) < startOfToday()) {
    throw new AppError(400, 'Deadline cannot be in the past');
  }
  const job = await Job.create({ ...data, employer: req.user._id, companyName: req.user.company.name });
  res.status(201).json({ job });
};

const findOwnedJob = async (req) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new AppError(404, 'Job not found');
  if (req.user.role !== 'admin' && !job.employer.equals(req.user._id)) {
    throw new AppError(403, 'You can only manage your own job posts');
  }
  return job;
};

const updateJob = async (req, res) => {
  const job = await findOwnedJob(req);
  job.set(pickJobFields(req.body));
  await job.save();
  res.json({ job });
};

// Shared with the admin controller: removes a job and its applications, and tells applicants.
const removeJobAndApplications = async (job) => {
  const applications = await Application.find({ job: job._id }).select('candidate');
  if (applications.length) {
    await Notification.insertMany(
      applications.map((a) => ({
        user: a.candidate,
        message: `"${job.title}" at ${job.companyName} was removed and your application closed.`,
      }))
    );
  }
  await Application.deleteMany({ job: job._id });
  await job.deleteOne();
};

const deleteJob = async (req, res) => {
  const job = await findOwnedJob(req);
  await removeJobAndApplications(job);
  res.json({ message: 'Job deleted' });
};

module.exports = {
  listJobs,
  listMyJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  removeJobAndApplications,
  startOfToday,
};
