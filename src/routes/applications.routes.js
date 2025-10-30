// Applications routes
const router = require('express').Router();
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { auth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../utils/roles');
const c = require('../controllers/application.controller');

router.use(auth);

// student applies
router.post('/:internshipId',
  requireRole(ROLES.STUDENT),
  validate,
  c.apply
);

// student views their applications
router.get('/me',
  requireRole(ROLES.STUDENT),
  c.myApplications
);

// company views applications for a posting
// company views accepted applications
router.get('/company/accepted',
  requireRole(ROLES.COMPANY),
  c.getAcceptedApplications
);

// company views applications for a specific posting
router.get('/company/:internshipId',
  requireRole(ROLES.COMPANY),
  c.forMyInternship
);

// company views applications for a posting


// company updates status
router.patch('/:id/status',
  requireRole(ROLES.COMPANY),
  body('status').notEmpty().withMessage('Status is required').isIn(['accept','reject']).withMessage('Invalid status'),
  validate,
  c.updateStatus
);

// company updates status (PUT alternative)
router.put('/:id/status',
  requireRole(ROLES.COMPANY),
  body('status').notEmpty().withMessage('Status is required').isIn(['accept','reject']).withMessage('Invalid status'),
  validate,
  c.updateStatus
);

// (removed duplicate route)

module.exports = router;
