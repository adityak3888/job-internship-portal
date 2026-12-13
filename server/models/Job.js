const mongoose = require('mongoose');

const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract'];
const WORK_MODES = ['On-site', 'Remote', 'Hybrid'];

const jobSchema = new mongoose.Schema(
  {
    employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyName: { type: String, required: true, trim: true, maxlength: 120 },
    title: { type: String, required: [true, 'Job title is required'], trim: true, maxlength: 120 },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 6000 },
    type: { type: String, enum: JOB_TYPES, required: [true, 'Job type is required'] },
    workMode: { type: String, enum: WORK_MODES, default: 'On-site' },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 100 },
    salary: { type: String, trim: true, maxlength: 80, default: '' },
    skills: { type: [String], default: [] },
    openings: { type: Number, min: [1, 'At least one opening is required'], max: 1000, default: 1 },
    deadline: Date,
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
    isHidden: { type: Boolean, default: false }, // set by admins to moderate a listing
    ownerSuspended: { type: Boolean, default: false }, // follows the employer account status
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, isHidden: 1, createdAt: -1 });

const Job = mongoose.model('Job', jobSchema);
Job.JOB_TYPES = JOB_TYPES;
Job.WORK_MODES = WORK_MODES;
module.exports = Job;
