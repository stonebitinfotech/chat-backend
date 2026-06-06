require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Company = require('../src/models/Company');
const Subscription = require('../src/models/Subscription');

const ADMIN = {
  name: 'Admin',
  email: 'admin@livechat.com',
  password: 'Admin@1234',
  role: 'admin',
};

async function createAdmin() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/livechat');
  console.log('Connected to MongoDB');

  let user = await User.findOne({ email: ADMIN.email });

  if (!user) {
    user = await User.create(ADMIN);
    console.log('Admin user created.');
  } else {
    console.log('Admin user already exists — checking company...');
  }

  if (!user.company) {
    const company = await Company.create({
      name: "Admin's Company",
      owner: user._id,
      plan: 'business',
      limits: { maxAgents: 999 },
    });

    const subscription = await Subscription.create({ company: company._id, plan: 'business' });

    company.subscription = subscription._id;
    await company.save();

    user.company = company._id;
    await user.save({ validateBeforeSave: false });

    console.log('Company and subscription created and linked.');
  } else {
    console.log('Company already linked.');
  }

  console.log('\nAdmin credentials:');
  console.log(`  Email:    ${ADMIN.email}`);
  console.log(`  Password: ${ADMIN.password}`);
  process.exit(0);
}

createAdmin().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
