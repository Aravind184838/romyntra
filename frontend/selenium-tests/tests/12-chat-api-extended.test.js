/**
 * 12-chat-api-extended.test.js — Extended Chat API Tests
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

async function createUser(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const r = await api.post('/auth/register', {
    name: `${prefix} ${ts}`, email: `${prefix.toLowerCase()}_${ts}@chat-ext.com`,
    phone: `+9184000${String(ts).slice(-5)}`, password: 'Password@123',
    dob: '1996-03-15', gender: 'not-specified'
  });
  return { token: r.data.token, id: r.data.user?._id, email: r.data.user?.email };
}

describe('💬 Extended Chat API', function () {
  this.timeout(40000);

  let u1, u2, u3, matchId12, matchId13;

  before(async () => {
    u1 = await createUser('ChatExtA');
    u2 = await createUser('ChatExtB');
    u3 = await createUser('ChatExtC');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };
    const auth2 = { headers: { Authorization: `Bearer ${u2.token}` } };
    const auth3 = { headers: { Authorization: `Bearer ${u3.token}` } };

    // Create match between 1 and 2
    await api.post('/swipe/like', { targetId: u2.id }, auth1);
    const r12 = await api.post('/swipe/like', { targetId: u1.id }, auth2);
    matchId12 = r12.data.match?._id;

    // Create match between 1 and 3
    await api.post('/swipe/like', { targetId: u3.id }, auth1);
    const r13 = await api.post('/swipe/like', { targetId: u1.id }, auth3);
    matchId13 = r13.data.match?._id;
  });

  const auth = (u) => ({ headers: { Authorization: `Bearer ${u.token}` } });

  it('GET /chat returns conversations list', async () => {
    const r = await api.get('/chat', auth(u1));
    assert.strictEqual(r.status, 200);
    assert(Array.isArray(r.data.conversations));
    assert(r.data.conversations.length >= 2);
  });

  it('conversations list contains matchId and user fields', async () => {
    const r = await api.get('/chat', auth(u1));
    const conv = r.data.conversations[0];
    assert(conv.matchId);
    assert(conv.user);
    assert(conv.user._id);
  });

  it('PUT /chat/:matchId/ai-toggle turns AI on', async () => {
    if (!matchId12) return this.skip();
    const r = await api.put(`/chat/${matchId12}/ai-toggle`, { enabled: true }, auth(u1));
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.data.aiEnabled, true);
  });

  it('PUT /chat/:matchId/ai-toggle turns AI off', async () => {
    if (!matchId12) return this.skip();
    const r = await api.put(`/chat/${matchId12}/ai-toggle`, { enabled: false }, auth(u1));
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.data.aiEnabled, false);
  });

  it('PUT /chat/:matchId/ai-toggle returns 403 for non-participant', async () => {
    if (!matchId12) return this.skip();
    const r = await api.put(`/chat/${matchId12}/ai-toggle`, { enabled: true }, auth(u3));
    assert.strictEqual(r.status, 403);
  });

  it('POST /chat/:matchId sends encrypted message properly', async () => {
    if (!matchId12) return this.skip();
    const r = await api.post(`/chat/${matchId12}`, { 
      content: '{"iv":"...","data":"..."}', 
      messageType: 'text',
      encrypted: true 
    }, auth(u1));
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.data.message.encrypted, true);
  });

  it('encrypted message appears in GET /chat as encrypted', async () => {
    if (!matchId12) return this.skip();
    const r = await api.get(`/chat/${matchId12}`, auth(u1));
    const messages = r.data.messages;
    const encMsg = messages.find(m => m.encrypted === true);
    assert(encMsg);
    assert.strictEqual(encMsg.content, '{"iv":"...","data":"..."}');
  });

  it('conversations list updates lastMessage correctly with encrypted preview', async () => {
    if (!matchId12) return this.skip();
    const r = await api.get('/chat', auth(u1));
    const conv = r.data.conversations.find(c => c.matchId === matchId12);
    assert(conv.lastMessage);
    assert(conv.lastMessage.content.includes('"iv"'));
  });

  it('sending image messageType succeeds', async () => {
    if (!matchId12) return this.skip();
    const r = await api.post(`/chat/${matchId12}`, { 
      content: 'https://example.com/image.jpg', 
      messageType: 'image'
    }, auth(u1));
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.data.message.messageType, 'image');
  });

  it('image message appears in GET /chat with correct type', async () => {
    if (!matchId12) return this.skip();
    const r = await api.get(`/chat/${matchId12}`, auth(u1));
    const imgMsg = r.data.messages.find(m => m.messageType === 'image');
    assert(imgMsg);
    assert.strictEqual(imgMsg.content, 'https://example.com/image.jpg');
  });

});
