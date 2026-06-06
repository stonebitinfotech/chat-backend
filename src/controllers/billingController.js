const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Company = require('../models/Company');
const Subscription = require('../models/Subscription');
const Plan = require('../models/Plan');

const PLAN_LIMITS = {
  free: { maxAgents: 1, maxChatsPerMonth: 100 },
  pro: { maxAgents: 5, maxChatsPerMonth: 5000 },
  business: { maxAgents: Infinity, maxChatsPerMonth: Infinity },
};

exports.getPlans = async (req, res, next) => {
  try {
    const plans = [
      {
        id: 'free', name: 'Free', price: { monthly: 0, annual: 0 },
        features: { maxAgents: 1, maxChatsPerMonth: 100, fileUploads: false, analytics: false, customBranding: false },
        popular: false,
      },
      {
        id: 'pro', name: 'Pro', price: { monthly: 29, annual: 290 },
        features: { maxAgents: 5, maxChatsPerMonth: 5000, fileUploads: true, analytics: true, customBranding: true },
        popular: true,
      },
      {
        id: 'business', name: 'Business', price: { monthly: 79, annual: 790 },
        features: { maxAgents: -1, maxChatsPerMonth: -1, fileUploads: true, analytics: true, advancedAnalytics: true, customBranding: true, apiAccess: true, prioritySupport: true },
        popular: false,
      },
    ];
    res.json({ success: true, data: plans });
  } catch (error) {
    next(error);
  }
};

exports.getSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findOne({ company: req.company._id });
    const company = await Company.findById(req.company._id);
    res.json({ success: true, data: { subscription, plan: company.plan, limits: company.limits } });
  } catch (error) {
    next(error);
  }
};

exports.createCheckoutSession = async (req, res, next) => {
  try {
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY === 'sk_test_your_stripe_secret_key') {
      return res.status(503).json({ success: false, message: 'Stripe is not configured. Please add your Stripe keys.' });
    }

    const { plan, billingCycle = 'monthly' } = req.body;
    if (!['pro', 'business'].includes(plan)) {
      return res.status(400).json({ success: false, message: 'Invalid plan.' });
    }

    const priceIds = {
      pro: { monthly: process.env.STRIPE_PRICE_PRO_MONTHLY, annual: process.env.STRIPE_PRICE_PRO_ANNUAL },
      business: { monthly: process.env.STRIPE_PRICE_BUSINESS_MONTHLY, annual: process.env.STRIPE_PRICE_BUSINESS_ANNUAL },
    };

    const priceId = priceIds[plan]?.[billingCycle];
    if (!priceId) return res.status(400).json({ success: false, message: 'Price not found.' });

    let customerId = req.company.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: req.user.email, name: req.company.name });
      customerId = customer.id;
      await Company.findByIdAndUpdate(req.company._id, { stripeCustomerId: customerId });
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${process.env.CLIENT_URL}/dashboard/billing?success=true`,
      cancel_url: `${process.env.CLIENT_URL}/dashboard/billing?canceled=true`,
      metadata: { companyId: req.company._id.toString(), plan, billingCycle },
    });

    res.json({ success: true, data: { url: session.url } });
  } catch (error) {
    next(error);
  }
};

exports.createPortalSession = async (req, res, next) => {
  try {
    if (!process.env.STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY === 'sk_test_your_stripe_secret_key') {
      return res.status(503).json({ success: false, message: 'Stripe is not configured.' });
    }

    const customerId = req.company.stripeCustomerId;
    if (!customerId) return res.status(400).json({ success: false, message: 'No billing account found.' });

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.CLIENT_URL}/dashboard/billing`,
    });

    res.json({ success: true, data: { url: session.url } });
  } catch (error) {
    next(error);
  }
};

exports.handleWebhook = async (req, res, next) => {
  try {
    if (!process.env.STRIPE_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET === 'whsec_your_webhook_secret') {
      return res.status(200).json({ received: true });
    }

    const sig = req.headers['stripe-signature'];
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const { companyId, plan, billingCycle } = session.metadata;

      await Company.findByIdAndUpdate(companyId, {
        plan,
        'limits.maxAgents': PLAN_LIMITS[plan].maxAgents,
        'limits.maxChatsPerMonth': PLAN_LIMITS[plan].maxChatsPerMonth,
      });

      await Subscription.findOneAndUpdate(
        { company: companyId },
        {
          plan,
          status: 'active',
          billingCycle,
          stripeSubscriptionId: session.subscription,
          stripeCustomerId: session.customer,
        },
        { upsert: true }
      );
    }

    if (event.type === 'customer.subscription.deleted') {
      const subscription = event.data.object;
      const sub = await Subscription.findOne({ stripeSubscriptionId: subscription.id });
      if (sub) {
        await Company.findByIdAndUpdate(sub.company, {
          plan: 'free',
          'limits.maxAgents': 1,
          'limits.maxChatsPerMonth': 100,
        });
        await Subscription.findByIdAndUpdate(sub._id, { plan: 'free', status: 'canceled', canceledAt: new Date() });
      }
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};
