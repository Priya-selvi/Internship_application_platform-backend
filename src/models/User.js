// User model
const { Schema, model } = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, unique: true, required: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['student', 'company', 'admin'], default: 'student' },

  // student fields
  dob: Date,
  gender: { type: String, enum: ['male', 'female', 'other'] },
  phone: String,
  altPhone: String,
  address: String,
  city: String,
  state: String,
  pincode: String,

  // academic details
  collegeName: String,
  degree: String,
  branch: String,
  year: String,
  grading: String,
  passingYear: String,

  // skills & achievements
  technicalSkills: [String],
  softSkills: [String],
  certifications: [String],
  participations: [String],

  // resume
  resumeUrl: String,
  skills: [String], // legacy, can be used for quick search

  // profile completion
  profileCompleted: { type: Boolean, default: false },
  // OAuth provider ids
  googleId: { type: String, index: true, sparse: true },
  // Password reset
  resetPasswordToken: { type: String, index: true, sparse: true },
  resetPasswordExpires: Date,

  // ...existing code...
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  // Only hash if a password is present and modified
  if (!this.password || !this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = model('User', userSchema);
