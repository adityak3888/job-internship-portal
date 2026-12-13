const Application = require('../models/Application');
const Job = require('../models/Job');
const Notification = require('../models/Notification');
const { AppError } = require('../middleware/errorMiddleware');
const { startOfToday } = require('./jobController');

const apply = async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job || job.isHidden || job.ownerSuspended) throw new AppError(404, 'Job not found');
  if (job.status !== 'open' || (job.deadline && job.deadline < startOfToday())) {
    throw new AppError(400, 'This job is no longer accepting applications');
  }

  const resumeUrl = String(req.body?.resumeUrl || req.user.profile.resumeUrl || '').trim();
  if (!/^https?:\/\/\S+$/i.test(resumeUrl)) {
    throw new AppError(400, 'Add a resume link starting with http:// or https://');
  }

  const existing = await Application.findOne({ job: job._id, candidate: req.user._id });
  if (existing) throw new AppError(409, 'You have already applied for this job');

  const application = await Application.create({
    job: job._id,
    candidate: req.user._id,
    employer: job.employer,
    resumeUrl,
    coverLetter: String(req.body?.coverLetter || ''),
  });
  await Notification.create({
    user: job.employer,
    message: `${req.user.name} applied for "${job.title}".`,
    link: `/employer/jobs/${job._id}/applicants`,
  });
  res.status(201).json({ application });
};

const myApplications = async (req, res) => {
  const applications = await Application.find({ candidate: req.user._id })
    .populate('job', 'title companyName location type status')
    .sort({ createdAt: -1 });
  res.json({ applications });
};

const jobApplicants = async (req, res) => {
  const job = await Job.findById(req.params.jobId);
  if (!job) throw new AppError(404, 'Job not found');
  if (!job.employer.equals(req.user._id)) throw new AppError(403, 'You can only view applicants for your own jobs');

  const applications = await Application.find({ job: job._id })
    .populate('candidate', 'name email profile')
    .sort({ createdAt: -1 });
  res.json({ job, applications });
};

const updateStatus = async (req, res) => {
  const status = req.body?.status;
  const allowed = ['applied', 'reviewing', 'shortlisted', 'rejected', 'hired'];
  if (!allowed.includes(status)) throw new AppError(400, `Status must be one of: ${allowed.join(', ')}`);

  const application = await Application.findById(req.params.id).populate('job', 'title companyName');
  if (!application) throw new AppError(404, 'Application not found');
  if (!application.employer.equals(req.user._id)) {
    throw new AppError(403, 'You can only manage applicants for your own jobs');
  }
  if (application.status === 'withdrawn') throw new AppError(400, 'The candidate withdrew this application');

  if (application.status !== status) {
    application.status = status;
    await application.save();
    await Notification.create({
      user: application.candidate,
      message: `Your application for "${application.job.title}" at ${application.job.companyName} is now ${status}.`,
      link: '/candidate/dashboard',
    });
  }
  res.json({ application });
};

const withdraw = async (req, res) => {
  const application = await Application.findById(req.params.id).populate('job', 'title');
  if (!application) throw new AppError(404, 'Application not found');
  if (!application.candidate.equals(req.user._id)) {
    throw new AppError(403, 'You can only withdraw your own applications');
  }
  if (['withdrawn', 'rejected', 'hired'].includes(application.status)) {
    throw new AppError(400, `An application that is ${application.status} cannot be withdrawn`);
  }
  application.status = 'withdrawn';
  await application.save();
  await Notification.create({
    user: application.employer,
    message: `${req.user.name} withdrew their application for "${application.job.title}".`,
    link: `/employer/jobs/${application.job._id}/applicants`,
  });
  res.json({ application });
};

module.exports = { apply, myApplications, jobApplicants, updateStatus, withdraw };
