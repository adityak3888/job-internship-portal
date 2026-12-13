const router = require('express').Router();
const c = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.get('/mine', authorize('candidate'), c.myApplications);
router.post('/jobs/:jobId', authorize('candidate'), c.apply);
router.get('/jobs/:jobId', authorize('employer'), c.jobApplicants);
router.patch('/:id/status', authorize('employer'), c.updateStatus);
router.patch('/:id/withdraw', authorize('candidate'), c.withdraw);

module.exports = router;
