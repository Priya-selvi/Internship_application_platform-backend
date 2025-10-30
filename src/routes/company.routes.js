// Company routes
const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { auth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../utils/roles');
const c = require('../controllers/company.controller');

router.use(auth);

// Save or update company profile
router.post('/profile',
  requireRole(ROLES.COMPANY),
  body('companyName')
    .notEmpty().withMessage('Company name is required'),
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('phone')
    .notEmpty().withMessage('Phone number is required')
    .matches(/^(\+91|91)?[6-9]\d{9}$/).withMessage('Invalid phone number format'),
  body('address')
    .notEmpty().withMessage('Address is required'),
  body('city')
    .notEmpty().withMessage('City is required'),
  body('state')
    .notEmpty().withMessage('State is required'),
  body('pincode')
    .notEmpty().withMessage('Pincode is required')
    .isNumeric().withMessage('Pincode must be numeric')
    .isLength({ min: 6, max: 6 }).withMessage('Pincode must be 6 digits long'),
    body('companyWebsite')
    .notEmpty().withMessage('Company website is required')
    .isURL().withMessage('Invalid website URL'),
  body('establishedYear')
    .notEmpty().withMessage('Established year is required')
    .isNumeric().withMessage('Established year must be numeric')
    .isLength({ min: 4, max: 4 }).withMessage('Established year must be 4 digits long'),
  body('description')
    .notEmpty().withMessage('Description is required')
    .isLength({ min: 10 }).withMessage('Description must be at least 10 characters long'),
  body('industry')
    .notEmpty().withMessage('Industry is required'),
  validate,
  c.saveCompanyProfile
);

// Get company profile
router.get('/profile', requireRole(ROLES.COMPANY), c.getCompanyProfile);

module.exports = router;
