// Profile update controller
const path = require('path');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

exports.updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, 'User not found');

  // If file uploaded, set resumeUrl
  if (req.file) {
    user.resumeUrl = `/uploads/${req.file.filename}`;
  }

  // Update all other fields from body
  const fields = [
    'dob','gender','phone','altPhone','address','city','state','pincode',
    'collegeName','degree','branch','year','grading','passingYear',
    'technicalSkills','softSkills','certifications','participations'
  ];
  fields.forEach(f => {
    if (req.body[f] !== undefined) user[f] = req.body[f];
  });

  const techSkills = req.body.technicalSkills || user.technicalSkills || [];
  const softSkills = req.body.softSkills || user.softSkills || [];
  user.skills = [...new Set([].concat(techSkills, softSkills))];

  // Ensure resume is mandatory for students
  if (user.role === 'student' && !user.resumeUrl) {
    throw new ApiError(400, 'Resume is mandatory for students');
  }
  
  // Mark profile as completed if all required fields are present
  const required = ['dob','gender','phone','address','city','state','pincode','collegeName','degree','branch','year','grading','passingYear','resumeUrl'];
  user.profileCompleted = required.every(f => user[f]);

  await user.save();
  res.status(200).json({ profileCompleted: user.profileCompleted, user });
});

// Get all details of the logged-in user
exports.getMyProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  console.log(user)
  if (!user) throw new ApiError(404, 'User not found');
  res.json(user);
});
