// Admin dashboard stats route
// Admin routes
const router = require('express').Router();
const { auth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../utils/roles');
const c = require('../controllers/admin.controller');

router.use(auth, requireRole(ROLES.ADMIN));

router.get('/companies', c.listCompanies);
router.patch('/companies/:id/approve', c.approveCompany);
router.patch('/companies/:id/reject', c.rejectCompany);
router.get('/companies/:id', c.getCompanyById);
router.get('/stats', c.getDashboardStats);
router.get('/monthly-analytics', c.getMonthlyAnalytics);

module.exports = router;
