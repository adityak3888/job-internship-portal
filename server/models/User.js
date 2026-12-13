const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const text = (max) => ({ type: String, trim: true, maxlength: max, default: '' });

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: { type: String, enum: ['candidate', 'employer', 'admin'], default: 'candidate' },
    isActive: { type: Boolean, default: true },
    profile: {
      headline: text(120),
      phone: text(30),
      location: text(100),
      bio: text(2000),
      skills: { type: [String], default: [] },
      education: text(1000),
      experience: text(2000),
      resumeUrl: text(500),
      portfolioUrl: text(500),
    },
    company: {
      name: text(120),
      website: text(500),
      location: text(100),
      industry: text(100),
      size: text(40),
      description: text(3000),
    },
    passwordChangedAt: Date,
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

userSchema.methods.matchPassword = function matchPassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpires;
  delete obj.passwordChangedAt;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
