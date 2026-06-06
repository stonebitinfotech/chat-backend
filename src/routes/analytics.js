const router = require('express').Router();
const analyticsController = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/overview', analyticsController.getOverview);
router.get('/chats', analyticsController.getChatStats);
router.get('/agents', analyticsController.getAgentPerformance);
router.get('/visitors', analyticsController.getVisitorStats);

module.exports = router;
