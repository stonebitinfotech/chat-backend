const router = require('express').Router();
const ticketController = require('../controllers/ticketController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/', ticketController.getTickets);
router.post('/', ticketController.createTicket);
router.get('/:id', ticketController.getTicket);
router.patch('/:id', ticketController.updateTicket);
router.post('/:id/reply', upload.array('files', 5), ticketController.replyToTicket);
router.delete('/:id', ticketController.deleteTicket);

module.exports = router;
