const router = require('express').Router();
const visitorController = require('../controllers/visitorController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', visitorController.getVisitors);
router.get('/:id', visitorController.getVisitor);
router.post('/:id/notes', visitorController.addNote);
router.patch('/:id/ban', visitorController.banVisitor);

module.exports = router;
