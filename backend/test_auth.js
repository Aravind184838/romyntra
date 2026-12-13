import mongoose from 'mongoose';
import User from './models/User.js';
import bcrypt from 'bcryptjs';

async function run() {
  await mongoose.connect('mongodb://localhost:27017/romyntra');
  console.log('Connected to MongoDB');

  const email = 'priya@demo.com';
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    console.log(`User ${email} not found`);
  } else {
    console.log(`User found: ${user.name}`);
    console.log(`Email: ${user.email}`);
    console.log(`Password Hash in DB: ${user.password}`);
    const isMatch = await bcrypt.compare('Demo@123', user.password);
    console.log(`Comparing 'Demo@123' with DB hash: ${isMatch}`);
  }

  await mongoose.connection.close();
}

run().catch(console.error);
