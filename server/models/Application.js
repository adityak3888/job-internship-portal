const mongoose = require('mongoose');

const STATUSES = ['applied', 'reviewing', 'shortlisted', 'rejected', 'hired', 'withdrawn'];

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    coverLetter: { type: String, trim: true, maxlength: 4000, default: '' },
    resumeUrl: { type: String, required: [true, 'A resume link is required'], trim: true, maxlength: 500 },
    status: { type: String, enum: STATUSES, default: 'applied' },
  },
  { timestamps: true }
);

// One application per candidate per job, enforced by the database.
applicationSchema.index({ job: 1, candidate: 1 }, { unique: true });

const Application = mongoose.model('Application', applicationSchema);
Application.STATUSES = STATUSES;
module.exports = Application;
