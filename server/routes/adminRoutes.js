const router = require('express').Router();
const c = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect, authorize('admin'));
router.get('/stats', c.getStats);
router.get('/users', c.listUsers);
router.patch('/users/:id/status', c.setUserStatus);
router.delete('/users/:id', c.deleteUser);
router.get('/jobs', c.listAllJobs);
router.patch('/jobs/:id/hidden', c.setJobHidden);
router.delete('/jobs/:id', c.removeJob);

module.exports = router;
