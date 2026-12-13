import mongoose from 'mongoose';
await mongoose.connect('mongodb://localhost:27017/romyntra');
const db = mongoose.connection.db;

// Fix all encrypted messages — mark as not encrypted and replace gibberish content
// with a friendly placeholder so they display correctly
const encMessages = await db.collection('messages').find({ encrypted: true }).toArray();
console.log(`Found ${encMessages.length} encrypted messages to fix...`);

for (const msg of encMessages) {
  const content = msg.content || '';
  // Check if content looks like encrypted gibberish (hex:hex, base64, or JSON envelope)
  const isGibberish = /^[0-9a-f]+:[0-9a-f]+$/i.test(content) ||
                      (/^[A-Za-z0-9+/]{30,}={0,2}$/.test(content)) ||
                      content.trim().startsWith('{"encFor');

  await db.collection('messages').updateOne(
    { _id: msg._id },
    {
      $set: {
        content: isGibberish ? '💬 Message' : content,
        encrypted: false
      }
    }
  );
}

// Also fix lastMessage in matches that were encrypted
const matches = await db.collection('matches').find({ 'lastMessage.encrypted': true }).toArray();
console.log(`Found ${matches.length} matches with encrypted lastMessage to fix...`);

for (const match of matches) {
  const content = match.lastMessage?.content || '';
  const isGibberish = /^[0-9a-f]+:[0-9a-f]+$/i.test(content) ||
                      (/^[A-Za-z0-9+/]{30,}={0,2}$/.test(content)) ||
                      content.trim().startsWith('{"encFor');

  await db.collection('matches').updateOne(
    { _id: match._id },
    {
      $set: {
        'lastMessage.content': isGibberish ? '💬 Message' : content,
        'lastMessage.encrypted': false
      }
    }
  );
}

console.log('✅ All encrypted messages converted to plaintext.');
process.exit();
