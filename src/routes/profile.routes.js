// Profile update route
const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const c = require('../controllers/profile.controller');

// Multer config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `resume_${req.user.id}_${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });


router.use(auth);

// GET /api/profile/me - fetch logged-in user's details
router.get('/me', c.getMyProfile);

// PATCH /api/profile
router.patch('/',
  body('phone')
    .optional()
    .matches(/^(\+91|91)?[6-9]\d{9}$/).withMessage('Invalid phone number format'),
  body('altPhone')
    .optional()
    .matches(/^(\+91|91)?[6-9]\d{9}$/).withMessage('Invalid alternate phone number format'),
  body('resumeUrl')
    .if(body('role').equals('student'))
    .notEmpty().withMessage('Resume is mandatory for students'),
  body('email')
    .optional()
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  validate,
  upload.single('resume'),
  c.updateProfile
);

module.exports = router;
