// Auth routes
const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { register, login, getProfile, googleAuth, forgotPassword, verifyResetToken, resetPassword } = require('../controllers/auth.controller');

router.post('/register',
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('phone')
    .optional()
    .matches(/^(\+91|91)?[6-9]\d{9}$/).withMessage('Invalid phone number format'),
  body('role')
    .optional()
    .isIn(['student', 'company']).withMessage('Role must be either student or company'),
  validate,
  register
);


router.post('/login',
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email'),
  body('password')
    .notEmpty().withMessage('Password is required'),
  validate,
  login
);

// Get current user profile
const { auth } = require('../middleware/auth');
router.get('/profile', auth, getProfile);

// Google token sign-in (frontend posts id_token)
router.post('/google',
  body('id_token').notEmpty().withMessage('id_token is required'),
  validate,
  googleAuth
);

// Forgot password: send reset link
router.post('/forgot',
  body('email').notEmpty().isEmail().withMessage('Valid email required'),
  validate,
  forgotPassword
);

// Verify reset token (optional)
router.get('/reset/:token',
  verifyResetToken
);

// Reset password (submit new password)
router.post('/reset/:token',
  body('password').notEmpty().isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  validate,
  resetPassword
);

module.exports = router;
