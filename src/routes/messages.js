const router = require('express').Router();
const messageController = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadLimiter } = require('../middleware/rateLimit');

router.use(protect);

router.get('/:conversationId', messageController.getMessages);
router.post('/:conversationId', uploadLimiter, upload.array('files', 5), messageController.sendMessage);
router.patch('/:conversationId/read', messageController.markAsRead);

module.exports = router;
