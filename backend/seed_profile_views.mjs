import mongoose from 'mongoose';
await mongoose.connect('mongodb://localhost:27017/romyntra');
const db = mongoose.connection.db;

// Get all non-admin users
const users = await db.collection('users').find({ role: 'user' }).project({ _id: 1 }).toArray();
const ids = users.map(u => u._id);
console.log(`Total users: ${ids.length}`);

// For each user, add random profile views from other users
let totalViewsAdded = 0;
for (const user of users) {
  // Random number of viewers: 3 to 15
  const numViewers = 3 + Math.floor(Math.random() * 13);
  const viewers = [];
  const shuffled = ids.filter(id => id.toString() !== user._id.toString());
  
  // Pick random unique viewers
  for (let i = 0; i < Math.min(numViewers, shuffled.length); i++) {
    const randIdx = Math.floor(Math.random() * shuffled.length);
    const viewerId = shuffled.splice(randIdx, 1)[0];
    viewers.push({
      viewedBy: viewerId,
      viewedAt: new Date(Date.now() - Math.floor(Math.random() * 7 * 24 * 60 * 60 * 1000)) // within last 7 days
    });
  }

  await db.collection('users').updateOne(
    { _id: user._id },
    { $set: { profileViews: viewers } }
  );
  totalViewsAdded += viewers.length;
}

console.log(`✅ Added ${totalViewsAdded} profile views across ${ids.length} users.`);
process.exit();
