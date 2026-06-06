const router = require('express').Router();
const agentController = require('../controllers/agentController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect);

router.get('/', agentController.getAgents);
router.post('/invite', restrictTo('admin', 'manager'), agentController.inviteAgent);
router.get('/:id', agentController.getAgent);
router.patch('/:id', restrictTo('admin', 'manager'), agentController.updateAgent);
router.patch('/:id/suspend', restrictTo('admin', 'manager'), agentController.suspendAgent);
router.patch('/:id/activate', restrictTo('admin', 'manager'), agentController.activateAgent);
router.delete('/:id', restrictTo('admin'), agentController.removeAgent);

module.exports = router;
