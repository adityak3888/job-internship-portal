require('dotenv').config({ quiet: true });
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Job = require('./models/Job');
const Application = require('./models/Application');
const Notification = require('./models/Notification');

const PASSWORD = 'Password123!';
const inDays = (n) => new Date(new Date(Date.now() + n * 86400000).setUTCHours(0, 0, 0, 0));

// Creates the first admin without touching other data: npm run seed -- --admin
const createAdmin = async () => {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters)');
  }
  await connectDB();
  if (await User.exists({ email: ADMIN_EMAIL.toLowerCase() })) throw new Error('That email is already registered');
  await User.create({ name: 'Portal Admin', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: 'admin' });
  console.log(`Admin created: ${ADMIN_EMAIL}`);
};

const seed = async () => {
  if (!process.env.MONGO_URI) throw new Error('Missing MONGO_URI. Copy server/.env.example to server/.env');
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed in production: seeding deletes all data');
  }
  await connectDB();
  await Promise.all([User, Job, Application, Notification].map((m) => m.deleteMany({})));
  await Promise.all([User, Job, Application, Notification].map((m) => m.syncIndexes()));

  // create() (not insertMany) so the password hashing hook runs.
  const [, acme, globex, asha, ravi] = await User.create([
    { name: 'Portal Admin', email: 'admin@portal.test', password: PASSWORD, role: 'admin' },
    {
      name: 'Meera Nair', email: 'hr@acme.test', password: PASSWORD, role: 'employer',
      company: { name: 'Acme Labs', location: 'Bengaluru', industry: 'Software', size: '51-200', website: 'https://example.com', description: 'We build developer tools.' },
    },
    {
      name: 'Arjun Mehta', email: 'jobs@globex.test', password: PASSWORD, role: 'employer',
      company: { name: 'Globex Finance', location: 'Mumbai', industry: 'Fintech', size: '201-500', website: 'https://example.org', description: 'Payments and lending products.' },
    },
    {
      name: 'Asha Verma', email: 'asha@student.test', password: PASSWORD, role: 'candidate',
      profile: { headline: 'CS student, frontend focus', location: 'Pune', skills: ['React', 'JavaScript', 'CSS'], education: 'B.Tech Computer Science', resumeUrl: 'https://example.com/asha-resume.pdf' },
    },
    {
      name: 'Ravi Kumar', email: 'ravi@student.test', password: PASSWORD, role: 'candidate',
      profile: { headline: 'Backend and cloud enthusiast', location: 'Delhi', skills: ['Node.js', 'MongoDB'], resumeUrl: 'https://example.com/ravi-resume.pdf' },
    },
  ]);

  const job = (employer, title, type, workMode, location, salary, skills, days) => ({
    employer: employer._id,
    companyName: employer.company.name,
    title, type, workMode, location, salary, skills,
    deadline: inDays(days),
    description: `${employer.company.name} is hiring for the role of ${title}.\n\nYou will work with a small team, ship real features and get regular feedback.\n\nRequirements: ${skills.join(', ')}.`,
  });

  const jobs = await Job.create([
    job(acme, 'Frontend Developer Intern', 'Internship', 'Hybrid', 'Bengaluru', '₹25,000/month', ['React', 'Tailwind CSS'], 30),
    job(acme, 'Backend Engineer', 'Full-time', 'Remote', 'Remote, India', '₹12-18 LPA', ['Node.js', 'Express', 'MongoDB'], 45),
    job(acme, 'QA Intern', 'Internship', 'On-site', 'Bengaluru', '₹18,000/month', ['Testing', 'JavaScript'], 20),
    job(globex, 'Data Analyst', 'Full-time', 'On-site', 'Mumbai', '₹8-11 LPA', ['SQL', 'Python'], 25),
    job(globex, 'Cloud Operations Intern', 'Internship', 'Hybrid', 'Pune', '₹22,000/month', ['AWS', 'Linux'], 35),
    job(globex, 'Part-time Content Writer', 'Part-time', 'Remote', 'Remote, India', '₹500/hour', ['Writing', 'Finance'], 15),
  ]);

  const apply = (candidate, j, status) => ({
    job: j._id, candidate: candidate._id, employer: j.employer, status,
    resumeUrl: candidate.profile.resumeUrl,
    coverLetter: 'I would love to contribute to your team.',
  });
  await Application.create([
    apply(asha, jobs[0], 'shortlisted'),
    apply(asha, jobs[3], 'applied'),
    apply(ravi, jobs[1], 'reviewing'),
  ]);
  await Notification.create([
    { user: asha._id, message: 'Your application for "Frontend Developer Intern" is now shortlisted.', link: '/candidate/dashboard' },
    { user: acme._id, message: 'Ravi Kumar applied for "Backend Engineer".', link: `/employer/jobs/${jobs[1]._id}/applicants` },
  ]);

  console.log(`Seed complete. All demo accounts use the password ${PASSWORD}`);
  console.log('admin@portal.test | hr@acme.test | jobs@globex.test | asha@student.test | ravi@student.test');
};

(process.argv.includes('--admin') ? createAdmin() : seed())
  .catch((err) => {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
