const router = require('express').Router();
const c = require('../controllers/jobController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/', c.listJobs);
router.get('/mine', protect, authorize('employer'), c.listMyJobs); // must precede /:id
router.get('/:id', optionalAuth, c.getJob);
router.post('/', protect, authorize('employer'), c.createJob);
router.put('/:id', protect, authorize('employer'), c.updateJob);
router.delete('/:id', protect, authorize('employer', 'admin'), c.deleteJob);

module.exports = router;
