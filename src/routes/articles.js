const router = require('express').Router();
const articleController = require('../controllers/articleController');
const { protect } = require('../middleware/auth');

// Public widget endpoints (no auth)
router.get('/public', articleController.getPublicArticles);
router.get('/public/:id', articleController.getPublicArticle);

// Admin endpoints
router.use(protect);
router.get('/', articleController.getArticles);
router.post('/', articleController.createArticle);
router.get('/:id', articleController.getArticle);
router.patch('/:id', articleController.updateArticle);
router.delete('/:id', articleController.deleteArticle);

module.exports = router;
