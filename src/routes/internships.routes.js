
// Internships routes
const router = require('express').Router();
const { body, query } = require('express-validator');
const validate = require('../middleware/validate');
const { auth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../utils/roles');
const c = require('../controllers/internship.controller');

router.get('/',
  query('mode').optional().isIn(['onsite','remote','hybrid']),
  validate,
  c.listInternships
);
router.patch('/:id/status',
  requireRole(ROLES.COMPANY),
  c.updateStatus
);
router.use(auth);

router.get('/mine',
  requireRole(ROLES.COMPANY),
  c.getMyInternships
);

router.get('/:id', c.getInternshipById);

router.post('/',
  requireRole(ROLES.COMPANY),
  body('title').notEmpty(),
  body('description').isLength({ min: 20 }),
  body('mode').optional().isIn(['onsite','remote','hybrid']),
  validate,
  c.createInternship
);

router.patch('/:id',
  requireRole(ROLES.COMPANY),
  validate,
  c.updateInternship
);

router.patch('/:id/toggle',
  requireRole(ROLES.COMPANY),
  c.toggleActive
);

module.exports = router;
