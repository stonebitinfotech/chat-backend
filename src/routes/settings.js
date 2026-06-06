const router = require('express').Router();
const settingsController = require('../controllers/settingsController');
const { protect, restrictTo } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/', settingsController.getSettings);
router.patch('/company', restrictTo('admin'), upload.single('logo'), settingsController.updateCompanySettings);
router.patch('/widget', restrictTo('admin', 'manager'), upload.single('chatImage'), settingsController.updateWidgetSettings);
router.get('/widget-script', settingsController.getWidgetScript);

module.exports = router;
