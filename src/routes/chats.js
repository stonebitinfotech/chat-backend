const router = require('express').Router();
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', chatController.getConversations);
router.get('/:id', chatController.getConversation);
router.patch('/:id/assign', chatController.assignConversation);
router.patch('/:id/close', chatController.closeConversation);
router.patch('/:id/reopen', chatController.reopenConversation);
router.patch('/:id/transfer', chatController.transferConversation);
router.post('/:id/notes', chatController.addInternalNote);

module.exports = router;
