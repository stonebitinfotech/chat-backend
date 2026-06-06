const router = require('express').Router();
const billingController = require('../controllers/billingController');
const { protect } = require('../middleware/auth');

router.get('/plans', billingController.getPlans);
router.post('/webhook', billingController.handleWebhook);

router.use(protect);

router.get('/subscription', billingController.getSubscription);
router.post('/checkout', billingController.createCheckoutSession);
router.post('/portal', billingController.createPortalSession);

module.exports = router;
