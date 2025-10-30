

// Admin controller
const nodemailer = require('nodemailer');
const User = require('../models/User');
const Company = require('../models/Company');
const Internship = require('../models/Internship'); // Make sure this model exists
const Application = require('../models/Application');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');


// Configure nodemailer transporter (use your SMTP credentials)
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: "internconnectnec@gmail.com",
    pass: "lyez sckg lvsw lyfn"
  }
});

exports.getDashboardStats = asyncHandler(async (_req, res) => {
  const [totalStudents, totalCompanies, totalInternships, pendingApprovals, approvedCompanies, rejectedCompanies] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    Company.countDocuments(),
    Internship.countDocuments(),
    Company.countDocuments({ companyStatus: 'pending' }),
    Company.countDocuments({ companyStatus: 'approved' }),
    Company.countDocuments({ companyStatus: 'rejected' })
  ]);
  res.json({
    totalStudents,
    totalCompanies,
    totalInternships,
    pendingApprovals,
    approvedCompanies,
    rejectedCompanies
  });
});

exports.listCompanies = asyncHandler(async (_req, res) => {
  const companies = await Company.find({ role: 'company' }).select('-password');
  res.json(companies);
});

exports.getCompanyById = asyncHandler(async (req, res) => {
  const company = await Company.find({ _id: req.params.id }).select('-password');
  const internships = await Internship.find({ company: req.params.id }).select('applicants');

  // ✅ internship count
  const internshipCount = internships.length;

  // ✅ applicant count (sum of all applicants in each internship)
  const applicantCount = internships.reduce((sum, internship) => sum + (internship.applicants?.length || 0), 0);
    res.json({
    company,
    applicantCount,
    internshipCount
  });
});

exports.approveCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ _id: req.params.id, role: 'company' });
  if (!company) throw new ApiError(404, 'Company not found');
  company.companyStatus = 'approved';

  // Send approval email
  if (company.email) {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: company.email,
      subject: 'Your Company Registration Was Approved',
      text: `Dear ${company.companyName},\n\nCongratulations! We are pleased to inform you that ${company.companyName} registration has been successfully approved.\n\nYou now have full access to all features and services available on our platform. We’re delighted to have you on board and look forward to a successful partnership.\n\nThank you for choosing to collaborate with us.\n\nWarm regards,\nAdmin Team\nInternConnect` 
    });
  }

  await company.save();

  res.json({ message: 'Approved and email sent' });
});

exports.rejectCompany = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ _id: req.params.id, role: 'company' });
  if (!company) throw new ApiError(404, 'Company not found');
  company.companyStatus = 'rejected';

  // Send rejection email
  const { rejectionReason } = req.body;
  if (company.email) {
    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: company.email,
      subject: 'Your Company Registration Was Rejected',
      text: `Dear ${company.companyName},\n\nWe appreciate your interest in registering your company with us. After careful review, we regret to inform you that ${company.companyName} registration has not been approved at this time.\n\nReason: ${rejectionReason || 'No reason provided.'}\n\nWe truly value the time and effort you invested in the application process. You are welcome to review your submission, make the necessary updates, and reapply. Our team will be happy to reconsider your application upon resubmission.\n\nThank you for your understanding and continued interest in partnering with us.\n\nWarm regards,\nAdmin Team\nInternConnect` 
    });
  }
  await company.save();

  res.json({ message: 'Rejected and email sent' });
});

exports.getMonthlyAnalytics = asyncHandler(async (_req, res) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Applications monthly data
  const applicationsAgg = await Application.aggregate([
    {
      $group: {
        _id: { $month: '$createdAt' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id': 1 } }
  ]);
  const applications = months.map((month, index) => {
    const data = applicationsAgg.find(a => a._id === index + 1);
    return { month, value: data ? data.count : 0 };
  });

  // Internships monthly data
  const internshipsAgg = await Internship.aggregate([
    {
      $group: {
        _id: { $month: '$createdAt' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id': 1 } }
  ]);
  const internships = months.map((month, index) => {
    const data = internshipsAgg.find(a => a._id === index + 1);
    return { month, value: data ? data.count : 0 };
  });

  // Registrations (new users) monthly data
  const registrationsAgg = await User.aggregate([
    {
      $group: {
        _id: { $month: '$createdAt' },
        count: { $sum: 1 }
      }
    },
    { $sort: { '_id': 1 } }
  ]);
  const registrations = months.map((month, index) => {
    const data = registrationsAgg.find(a => a._id === index + 1);
    return { month, value: data ? data.count : 0 };
  });

  res.json({
    applications,
    internships,
    registrations
  });
});

