import mongoose from 'mongoose';
await mongoose.connect('mongodb://localhost:27017/romyntra');
const db = mongoose.connection.db;

const total = await db.collection('messages').countDocuments();
const enc = await db.collection('messages').countDocuments({ encrypted: true });
const aiEnc = await db.collection('messages').countDocuments({ encrypted: true, isAiReply: true });

console.log(`Total messages: ${total} | Encrypted: ${enc} | AI encrypted: ${aiEnc}`);

const samples = await db.collection('messages').find({ encrypted: true }).limit(5).toArray();
for (const m of samples) {
  console.log('---');
  console.log('  content (first 100):', m.content?.substring(0, 100));
  console.log('  isAiReply:', m.isAiReply, '| sender:', m.sender);
}

process.exit();
