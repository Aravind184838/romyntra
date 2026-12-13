/**
 * 07-swipe-match.test.js — Swipe & Match API E2E Tests
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

async function createUser(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const r = await api.post('/auth/register', {
    name: `${prefix} ${ts}`, email: `${prefix.toLowerCase()}_${ts}@e2e.com`,
    phone: `+9181000${String(ts).slice(-5)}`, password: 'Swipe@1234',
    dob: '1998-06-15', gender: 'not-specified'
  });
  return { token: r.data.token, id: r.data.user?._id, email: r.data.user?.email };
}

describe('👆 Swipe API', function () {
  this.timeout(30000);

  let userA, userB, userC;

  before(async () => {
    userA = await createUser('SwipeA');
    userB = await createUser('SwipeB');
    userC = await createUser('SwipeC');
  });

  const auth = (u) => ({ headers: { Authorization: `Bearer ${u.token}` } });

  it('POST /swipe/like with valid target returns 200', async () => {
    const r = await api.post('/swipe/like', { targetId: userB.id }, auth(userA));
    assert.strictEqual(r.status, 200);
  });

  it('like response contains success field', async () => {
    const r = await api.post('/swipe/like', { targetId: userC.id }, auth(userA));
    assert.strictEqual(r.data.success, true);
  });

  it('POST /swipe/pass with valid target returns 200', async () => {
    const userD = await createUser('PassD');
    const r = await api.post('/swipe/pass', { targetId: userD.id }, auth(userA));
    assert.strictEqual(r.status, 200);
  });

  it('pass response contains success field', async () => {
    const userE = await createUser('PassE');
    const r = await api.post('/swipe/pass', { targetId: userE.id }, auth(userA));
    assert.strictEqual(r.data.success, true);
  });

  it('POST /swipe/superlike with valid target returns 200', async () => {
    const userF = await createUser('SuperF');
    const r = await api.post('/swipe/superlike', { targetId: userF.id }, auth(userA));
    assert.strictEqual(r.status, 200);
  });

  it('superlike response has success field', async () => {
    const userG = await createUser('SuperG');
    const r = await api.post('/swipe/superlike', { targetId: userG.id }, auth(userA));
    assert.strictEqual(r.data.success, true);
  });

  it('cannot swipe on yourself', async () => {
    const r = await api.post('/swipe/like', { targetId: userA.id }, auth(userA));
    assert.strictEqual(r.status, 400);
  });

  it('swipe without targetId returns 400/500', async () => {
    const r = await api.post('/swipe/like', {}, auth(userA));
    assert([400, 500].includes(r.status));
  });

  it('swipe with invalid targetId returns 400/500', async () => {
    const r = await api.post('/swipe/like', { targetId: 'invalid' }, auth(userA));
    assert([400, 500].includes(r.status));
  });
});

describe('💘 Mutual Match', function () {
  this.timeout(30000);

  it('mutual like creates a match', async () => {
    const u1 = await createUser('Match1');
    const u2 = await createUser('Match2');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };
    const auth2 = { headers: { Authorization: `Bearer ${u2.token}` } };

    await api.post('/swipe/like', { targetId: u2.id }, auth1);
    const r = await api.post('/swipe/like', { targetId: u1.id }, auth2);
    assert.strictEqual(r.data.isMatch, true, 'Expected mutual match');
  });

  it('match response contains match object', async () => {
    const u1 = await createUser('MObj1');
    const u2 = await createUser('MObj2');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };
    const auth2 = { headers: { Authorization: `Bearer ${u2.token}` } };

    await api.post('/swipe/like', { targetId: u2.id }, auth1);
    const r = await api.post('/swipe/like', { targetId: u1.id }, auth2);
    assert(r.data.match, 'Expected match object');
    assert(r.data.match._id, 'Match should have _id');
  });

  it('match shows in GET /matches for both users', async () => {
    const u1 = await createUser('MList1');
    const u2 = await createUser('MList2');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };
    const auth2 = { headers: { Authorization: `Bearer ${u2.token}` } };

    await api.post('/swipe/like', { targetId: u2.id }, auth1);
    await api.post('/swipe/like', { targetId: u1.id }, auth2);

    const r1 = await api.get('/matches', auth1);
    const r2 = await api.get('/matches', auth2);
    assert(r1.data.matches?.length > 0, 'User1 should have matches');
    assert(r2.data.matches?.length > 0, 'User2 should have matches');
  });

  it('one-sided like does not create a match', async () => {
    const u1 = await createUser('OneSide1');
    const u2 = await createUser('OneSide2');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };

    const r = await api.post('/swipe/like', { targetId: u2.id }, auth1);
    assert.strictEqual(r.data.isMatch, false, 'One-sided like should not match');
  });

  it('superlike + like creates a match', async () => {
    const u1 = await createUser('SL1');
    const u2 = await createUser('SL2');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };
    const auth2 = { headers: { Authorization: `Bearer ${u2.token}` } };

    await api.post('/swipe/superlike', { targetId: u2.id }, auth1);
    const r = await api.post('/swipe/like', { targetId: u1.id }, auth2);
    assert.strictEqual(r.data.isMatch, true, 'Superlike + like should match');
  });

  it('pass + like does not create a match', async () => {
    const u1 = await createUser('PL1');
    const u2 = await createUser('PL2');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };
    const auth2 = { headers: { Authorization: `Bearer ${u2.token}` } };

    await api.post('/swipe/pass', { targetId: u2.id }, auth1);
    const r = await api.post('/swipe/like', { targetId: u1.id }, auth2);
    assert.strictEqual(r.data.isMatch, false, 'Pass + like should not match');
  });
});

describe('💬 Chat API', function () {
  this.timeout(30000);

  let u1, u2, matchId;

  before(async () => {
    u1 = await createUser('Chat1');
    u2 = await createUser('Chat2');
    const auth1 = { headers: { Authorization: `Bearer ${u1.token}` } };
    const auth2 = { headers: { Authorization: `Bearer ${u2.token}` } };
    await api.post('/swipe/like', { targetId: u2.id }, auth1);
    const r = await api.post('/swipe/like', { targetId: u1.id }, auth2);
    matchId = r.data.match?._id;
  });

  const auth = (u) => ({ headers: { Authorization: `Bearer ${u.token}` } });

  it('GET /chat/:matchId returns 200', async () => {
    if (!matchId) return;
    const r = await api.get(`/chat/${matchId}`, auth(u1));
    assert.strictEqual(r.status, 200);
  });

  it('chat response has messages array', async () => {
    if (!matchId) return;
    const r = await api.get(`/chat/${matchId}`, auth(u1));
    assert(Array.isArray(r.data.messages));
  });

  it('POST /chat/:matchId sends a message', async () => {
    if (!matchId) return;
    const r = await api.post(`/chat/${matchId}`, { content: 'Hello from E2E!', messageType: 'text' }, auth(u1));
    assert.strictEqual(r.status, 201);
  });

  it('sent message appears in GET /chat', async () => {
    if (!matchId) return;
    const r = await api.get(`/chat/${matchId}`, auth(u1));
    const found = r.data.messages?.some(m => m.content?.includes('Hello from E2E'));
    assert(found, 'Sent message should appear');
  });

  it('other user can see the message', async () => {
    if (!matchId) return;
    const r = await api.get(`/chat/${matchId}`, auth(u2));
    const found = r.data.messages?.some(m => m.content?.includes('Hello from E2E'));
    assert(found, 'Other user should see the message');
  });

  it('POST /chat/:matchId without content returns 400', async () => {
    if (!matchId) return;
    const r = await api.post(`/chat/${matchId}`, {}, auth(u1));
    assert.strictEqual(r.status, 400);
  });

  it('non-participant cannot access chat', async () => {
    if (!matchId) return;
    const outsider = await createUser('Outsider');
    const r = await api.get(`/chat/${matchId}`, auth(outsider));
    assert.strictEqual(r.status, 403);
  });

  it('GET /chat with invalid matchId returns 404/500', async () => {
    const r = await api.get('/chat/000000000000000000000000', auth(u1));
    assert([404, 500].includes(r.status));
  });

  it('PUT /chat/:matchId/read returns 200', async () => {
    if (!matchId) return;
    const r = await api.put(`/chat/${matchId}/read`, {}, auth(u2));
    assert.strictEqual(r.status, 200);
  });

  it('multiple messages can be sent', async () => {
    if (!matchId) return;
    await api.post(`/chat/${matchId}`, { content: 'Msg 2', messageType: 'text' }, auth(u2));
    await api.post(`/chat/${matchId}`, { content: 'Msg 3', messageType: 'text' }, auth(u1));
    const r = await api.get(`/chat/${matchId}`, auth(u1));
    assert(r.data.messages?.length >= 3, 'Expected at least 3 messages');
  });
});
