// Auth controller
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

const Company = require('../models/Company');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || '172783957111-3ki3gh0d27n6hr4u5f2p9hn1bd75k475.apps.googleusercontent.com');

exports.register = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    companyName,
    companyWebsite,
    address,
    city,
    state,
    pincode,
    phone,
    altPhone,
    description,
    establishedYear,
    industry
  } = req.body;

  // Basic validation
  if (!(name || companyName) || !email || !password) {
    throw new ApiError(400, 'Name, email and password are required');
  }

  if (role === 'admin') {
    throw new ApiError(400, 'Cannot self-register as admin');
  }

  const emailLower = email.toLowerCase();
console.log('role',role)
  // =========================
  // If registering a company
  // =========================
  if (role === 'company') {
    console.log('rolekkkk',companyName)
    if (!companyName) {
      throw new ApiError(400, 'Company name is required for company registration');
    }

    // Check if company already exists
    const exists = await Company.findOne({ email: emailLower });
    if (exists) throw new ApiError(409, 'Email already registered as company');

    const company = await Company.create({
      email: emailLower,
      password,
      role: 'company',
      companyName: companyName.trim(),
      companyWebsite,
      address,
      city,
      state,
      pincode,
      phone,
      altPhone,
      description,
      establishedYear,
      industry,
      companyStatus: 'pending'
    });

    return res.status(201).json({
      message: 'Company Registered',
      company: { id: company._id, role: company.role }
    });
  }

  // =========================
  // If registering a normal user
  // =========================
  const exists = await User.findOne({ email: emailLower });
  if (exists) throw new ApiError(409, 'Email already registered as user');

  const user = await User.create({
    name: name.trim(),
    email: emailLower,
    password,
    role: role || 'student'
  });

  return res.status(201).json({
    message: 'User Registered',
    user: { id: user._id, role: user.role }
  });
});




exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Try to find user in both collections
  let account = await User.findOne({ email }) || await Company.findOne({ email });
console.log('account',account)
  if (!account) {
    throw new ApiError(401, 'Invalid credentialsssss');
  }

  // Check password
  const isMatch = await account.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid credentials');
  }

  // If account is a company, check approval
  if (account.role === 'company' && account.companyStatus !== 'approved') {
    throw new ApiError(403, `Company ${account.companyStatus}`);
  }

  // Generate token
  const token = signToken(account);

  res.json({
    token,
    user: {
      id: account._id,
      name: account.name || account.companyName, // support both
      role: account.role,
    },
  });
});



// Return authenticated user profile
// Return authenticated user or company profile
exports.getProfile = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  let account;

  if (req.user.role === "company") {
    // ✅ Fetch from Company collection
    account = await Company.findById(req.user.id).select("-password");
    if (!account) {
      return res.status(404).json({ message: "Company not found" });
    }

    return res.json({
      id: account._id,
      name: account.companyName, // ✅ use companyName for display
      email: account.email,
      role: account.role,
      companyStatus: account.companyStatus,
      profileCompleted: account.profileCompleted,
      companyWebsite: account.companyWebsite,
      address: account.address,
      city: account.city,
      state: account.state,
      pincode: account.pincode,
      phone: account.phone,
      altPhone: account.altPhone,
      description: account.description,
      establishedYear: account.establishedYear,
      industry: account.industry
    });
  } else {
    // ✅ Fetch from User collection
    account = await User.findById(req.user.id).select("-password");
    if (!account) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.json({
      id: account._id,
      name: account.name,
      email: account.email,
      role: account.role,
      skills: account.skills,
      resume:account.resumeUrl,
      companyName: account.companyName,
      companyStatus: account.companyStatus
    });
  }
});

// Google Sign-In handler (frontend sends id_token)
exports.googleAuth = asyncHandler(async (req, res) => {
  const { id_token, role } = req.body;
  if (!id_token) throw new ApiError(400, 'id_token is required');

  // Verify the token with Google
  let ticket;
  try {
    ticket = await client.verifyIdToken({ idToken: id_token, audience: process.env.GOOGLE_CLIENT_ID });
  } catch (err) {
    throw new ApiError(401, 'Invalid Google token');
  }

  const payload = ticket.getPayload();
  if (!payload) throw new ApiError(401, 'Invalid Google token payload');
  if (!payload.email_verified) throw new ApiError(401, 'Google email not verified');

  const googleId = payload.sub;
  const email = (payload.email || '').toLowerCase();
  const displayName = payload.name || email.split('@')[0];

  // Try to find existing user or company
  let account = await User.findOne({ $or: [{ googleId }, { email }] }) || await Company.findOne({ $or: [{ googleId }, { email }] });

  // If found and is company, ensure approved
  if (account && account.role === 'company' && account.companyStatus !== 'approved') {
    throw new ApiError(403, `Company ${account.companyStatus}`);
  }

  // Create account if not found (default to student unless role=='company')
  if (!account) {
    if (role === 'company') {
      // create company (pending)
      const company = await Company.create({
        email,
        role: 'company',
        googleId,
        companyName: displayName,
        companyStatus: 'pending'
      });
      account = company;
    } else {
      const user = await User.create({
        name: displayName,
        email,
        role: 'student',
        googleId
      });
      account = user;
    }
  } else {
    // if account exists but missing googleId, link it
    if (!account.googleId) {
      account.googleId = googleId;
      await account.save();
    }
  }

  const token = signToken(account);
  res.json({ token, user: { id: account._id, name: account.name || account.companyName, role: account.role } });
});

// Helper: create transporter. If SMTP env not provided, create an Ethereal test account for dev.
async function getTransporter() {
  try {
    // If explicitly using Gmail service (easier for many developers)
    if ((process.env.SMTP_SERVICE || '').toLowerCase() === 'gmail' && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });
      return { transporter, isTest: false };
    }

    // Generic SMTP configuration (host, user, pass)
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });
      return { transporter, isTest: false };
    }

    // Fallback: create ethereal test account for development (won't deliver to real inbox)
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass }
    });
    return { transporter, isTest: true };
  } catch (err) {
    console.error('Failed to create mail transporter', err);
    return { transporter: null, isTest: false };
  }
}

// POST /auth/forgot
exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const emailLower = (email || '').toLowerCase();

  // Find user or company
  let account = await User.findOne({ email: emailLower }) || await Company.findOne({ email: emailLower });
  if (!account) {
    // For security, respond 200 even if not found
    return res.json({ message: 'If that email exists, a reset link will be sent.' });
  }

  // generate token
  const token = crypto.randomBytes(32).toString('hex');
  const expires = Date.now() + 1000 * 60 * 60; // 1 hour

  account.resetPasswordToken = token;
  account.resetPasswordExpires = new Date(expires);
  await account.save();

  const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password/${token}`;

  const { transporter, isTest } = await getTransporter();
  const fromAddr = process.env.EMAIL_FROM || process.env.SMTP_USER || 'internconnectnec@gmail.com';
  const mailOptions = {
    from: fromAddr,
    to: account.email,
    subject: 'Password reset for InternshipApp',
    text: `You requested a password reset. Click the link to reset your password: ${resetUrl}\n\nIf you did not request, ignore this email.`
  };

  if (!transporter) {
    // No transporter available — return link for development
    console.warn('Mail transporter not available; returning reset link in response');
    return res.json({ message: 'Reset link (development)', resetUrl });
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    if (isTest) {
      const preview = nodemailer.getTestMessageUrl(info);
      console.log('Ethereal preview URL:', preview);
      return res.json({ message: 'Reset link (development)', resetUrl, previewUrl: preview });
    }
    return res.json({ message: 'If that email exists, a reset link will be sent.' });
  } catch (err) {
    console.error('Error sending reset email', err);
    // Fallback: return the link so developer can continue testing
    return res.json({ message: 'Reset link (development)', resetUrl });
  }
});

// GET /auth/reset/:token
exports.verifyResetToken = asyncHandler(async (req, res) => {
  let token = req.params.token || req.body.token;
  if (!token) throw new ApiError(400, 'Token required');
  token = String(token).trim();
  console.log('verifyResetToken: incoming token', token);

  const now = new Date();
  // Check both collections separately for better diagnostics
  const userMatch = await User.findOne({ resetPasswordToken: token });
  const companyMatch = await Company.findOne({ resetPasswordToken: token });
  const account = (await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: now } })) || (await Company.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: now } }));

  if (!account) {
    console.warn('verifyResetToken: token not valid or expired', { token, userMatch: userMatch ? { id: userMatch._id, expires: userMatch.resetPasswordExpires } : null, companyMatch: companyMatch ? { id: companyMatch._id, expires: companyMatch.resetPasswordExpires } : null, now });
    throw new ApiError(400, 'Invalid or expired token');
  }
  return res.json({ message: 'Token valid' });
});

// POST /auth/reset/:token
exports.resetPassword = asyncHandler(async (req, res) => {
  let token = req.params.token || req.body.token;
  const { password } = req.body;
  if (!token) throw new ApiError(400, 'Token required');
  token = String(token).trim();
  console.log('resetPassword: incoming token', token);
  if (!password) throw new ApiError(400, 'Password required');

  const now = new Date();
  // Diagnostics: check both collections separately
  const userMatch = await User.findOne({ resetPasswordToken: token });
  const companyMatch = await Company.findOne({ resetPasswordToken: token });
  const account = (await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: now } })) || (await Company.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: now } }));
  if (!account) {
    console.warn('resetPassword: invalid or expired token', { token, userMatch: userMatch ? { id: userMatch._id, expires: userMatch.resetPasswordExpires } : null, companyMatch: companyMatch ? { id: companyMatch._id, expires: companyMatch.resetPasswordExpires } : null, now });
    throw new ApiError(400, 'Invalid or expired token');
  }

  // Update password and clear token
  account.password = password;
  account.resetPasswordToken = undefined;
  account.resetPasswordExpires = undefined;
  await account.save();

  console.log('resetPassword: password updated for account', { id: account._id, role: account.role });

  // Optionally issue a JWT after reset
  const authToken = signToken(account);
  res.json({ message: 'Password reset successful', token: authToken });
});

