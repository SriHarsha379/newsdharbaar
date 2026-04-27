// testCreateLogin.js
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');

async function run() {
  await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });

  // Create admin (simulate SuperAdmin create)
  const email = `admin${Date.now()}@example.com`;
  const plain = 'Admin@1234';
  const user = new User({ name: 'Admin Test', email, password: plain, role: 'admin' });

  try {
    await user.save();
    console.log('Saved user:', user.email, 'isApproved:', user.isApproved, 'isRejected:', user.isRejected);

    // Fetch and verify password is hashed
    const fetched = await User.findOne({ email });
    console.log('Stored password (hashed):', fetched.password.startsWith('$2'));

    // Try matchPassword
    const ok = await fetched.matchPassword(plain);
    console.log('Password match result:', ok);

  } catch (err) {
    console.error('Error during test:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

run();
