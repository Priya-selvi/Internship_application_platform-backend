// Internship controller
const Internship = require('../models/Internship');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

function parseDuration(durationStr) {
  if (!durationStr) return null;

  const regex = /(\d+)\s*(day|week|month|year)s?/i;
  const match = durationStr.match(regex);

  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();

  let durationInDays;

  switch (unit) {
    case 'day':
      durationInDays = value;
      break;
    case 'week':
      durationInDays = value * 7;
      break;
    case 'month':
      durationInDays = value * 30.44; // approximate
      break;
    case 'year':
      durationInDays = value * 365; // approximate
      break;
    default:
      durationInDays = value;
  }

  return durationInDays;
}

exports.getInternshipById = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id).populate('company', 'companyName name');
  if (!internship) throw new ApiError(404, 'Internship not found');
  res.json(internship);
});

exports.createInternship = asyncHandler(async (req, res) => {
  const { title, description, location, mode, duration, stipend, skills, openUntil } = req.body;
  console.log('values', Math.ceil(parseDuration(duration) / 7))
  const internship = await Internship.create({
    title, description, location, mode, durationWeeks:Math.ceil(parseDuration(duration) / 7), stipend,
    skills, openUntil, company: req.user.id
  });

  res.status(201).json(internship);
});

exports.listInternships = asyncHandler(async (req, res) => {
  const { q, location, mode, skill, active = 'true' } = req.query;
  const filter = { status: 'published' }; // Only published internships

  if (active === 'true') filter.isActive = true;
  if (location) filter.location = new RegExp(location, 'i'); // Case-insensitive location search
  if (mode) filter.mode = mode; // Match mode exactly
  if (skill) filter.skills = { $in: [skill] }; // Match any skill
  if (q) filter.$or = [
    { title: new RegExp(q, 'i') }, // Case-insensitive title search
    { description: new RegExp(q, 'i') } // Case-insensitive description search
  ];

  const items = await Internship.find(filter)
    .populate('company', 'companyName name')
    .populate('applicants', 'email name');
  res.json(items);
});

const Company = require('../models/Company');
exports.updateStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // status should be 'published' or 'closed'
  if (!['draft', 'published', 'closed'].includes(status)) {
    throw new ApiError(400, 'Invalid status');
  }
  // Find the internship and populate the company
  const internship = await Internship.findById(id).populate('company');
  if (!internship) throw new ApiError(404, 'Internship not found');
  // Check if the logged-in user is the owner of the company
  if (!internship.company || String(internship.company._id) !== String(req.user.id)) {
    throw new ApiError(403, 'Forbidden: Not your internship');
  }
  internship.status = status;
  await internship.save();
  res.json({ message: 'Status updated', internship });
});

exports.getMyInternships = asyncHandler(async (req, res) => {
  const items = await Internship.find({ company: req.user.id });
  res.json(items);
});

exports.updateInternship = asyncHandler(async (req, res) => {
  const item = await Internship.findOne({ _id: req.params.id, company: req.user.id });
  if (!item) throw new ApiError(404, 'Not found');
  Object.assign(item, req.body);
  await item.save();
  res.json(item);
});

exports.toggleActive = asyncHandler(async (req, res) => {
  const item = await Internship.findOne({ _id: req.params.id, company: req.user.id });
  if (!item) throw new ApiError(404, 'Not found');
  item.isActive = !item.isActive;
  await item.save();
  res.json(item);
});
