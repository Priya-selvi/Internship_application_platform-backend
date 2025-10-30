// Application controller
const Application = require('../models/Application');
const Internship = require('../models/Internship');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

exports.apply = asyncHandler(async (req, res) => {
  const { internshipId } = req.params;
  const { resumeUrl, coverLetter } = req.body;
console.log('internshipId',internshipId)
console.log('req.user.id',req.user.id)
  // 1️⃣ Find the internship
  const posting = await Internship.findById(internshipId);
  if (!posting || !posting.isActive) throw new ApiError(404, 'Internship not open');

  // 2️⃣ Check if the user already applied
  if (posting.applicants.includes(req.user.id)) {
    throw new ApiError(400, 'You have already applied for this internship');
  }

  // 3️⃣ Create the application
  const app = await Application.create({
    internship: internshipId,
    student: req.user.id,
    resumeUrl,
    coverLetter
  });

  // 4️⃣ Update internship's applicants array
  posting.applicants.push(req.user.id);
  await posting.save();

  // populate before returning so frontend has companyName when needed
  const populated = await Application.findById(app._id)
    .populate({ path: 'internship', populate: { path: 'company', select: 'companyName' } })
    .populate('student', 'name email skills phone');

  res.status(201).json(populated);
});


exports.myApplications = asyncHandler(async (req, res) => {
  const apps = await Application.find({ student: req.user.id })
    .populate({
      path: 'internship',
      populate: { path: 'company', select: 'companyName' }
    });
  res.json(apps);
});

// for company dashboard
exports.forMyInternship = asyncHandler(async (req, res) => {
  const { internshipId } = req.params;
  // Ensure the internship belongs to the requesting company
  const internship = await Internship.findById(internshipId).populate('company');
  if (!internship) throw new ApiError(404, 'Internship not found');
  const ownerId = internship.company && internship.company._id ? String(internship.company._id) : String(internship.company);
  if (ownerId !== String(req.user.id)) throw new ApiError(403, 'Not your internship');

  const apps = await Application.find({ internship: internshipId })
    .populate('student', 'name email skills phone')
    .populate({ path: 'internship', populate: { path: 'company', select: 'companyName' } });
  res.json(apps);
});

exports.updateStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;               // application id
  const { status } = req.body;             // accept/reject

  const allowed = ['accept', 'reject'];
  if (!allowed.includes(status)) throw new ApiError(422, `Invalid status. Allowed: ${allowed.join(', ')}`);

  // populate internship and student for response and ownership check
  const app = await Application.findById(id)
    .populate({ path: 'internship', populate: { path: 'company', select: 'companyName' } })
    .populate('student', 'name email skills phone');
  if (!app) throw new ApiError(404, 'Application not found');

  // Ensure the company owns the internship. app.internship.company may be an ObjectId or a populated object.
  let owner = null;
  if (app.internship) {
    if (app.internship.company && app.internship.company._id) owner = String(app.internship.company._id);
    else owner = String(app.internship.company);
  }
  if (!owner || owner !== String(req.user.id)) throw new ApiError(403, 'Not your internship');

  app.status = status;
  await app.save();

  res.json({ message: `Application ${status}`, application: app });
});

exports.getAcceptedApplications = asyncHandler(async (req, res) => {
  try {
    console.log('getAcceptedApplications called for user:', req.user.id);

    // First find internships owned by the company
    const companyInternships = await Internship.find({ company: req.user.id }).select('_id');
    console.log('Found internships:', companyInternships.length);

    // Get internship IDs
    const internshipIds = companyInternships.map(internship => internship._id);
    console.log('Internship IDs:', internshipIds);

    // Find applications with status 'accept' for these internships
    const acceptedApps = await Application.find({
      status: 'accept',
      internship: { $in: internshipIds }
    })
      .populate({ path: 'internship', populate: { path: 'company', select: 'companyName' } })
      .populate('student', 'name email skills phone');

    console.log('Found accepted applications:', acceptedApps.length);
    res.json(acceptedApps);
  } catch (error) {
    console.error('Error in getAcceptedApplications:', error);
    throw error;
  }
});
