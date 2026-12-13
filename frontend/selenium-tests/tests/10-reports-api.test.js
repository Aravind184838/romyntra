/**
 * 10-reports-api.test.js — Reports API E2E Tests
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

async function createUser(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const r = await api.post('/auth/register', {
    name: `${prefix} ${ts}`, email: `${prefix.toLowerCase()}_${ts}@reports.com`,
    phone: `+9182000${String(ts).slice(-5)}`, password: 'Password@123',
    dob: '1995-05-15', gender: 'not-specified'
  });
  return { token: r.data.token, id: r.data.user?._id, email: r.data.user?.email };
}

describe('🚩 Reports API', function () {
  this.timeout(30000);

  let userA, userB;

  before(async () => {
    userA = await createUser('Reporter');
    userB = await createUser('Reported');
  });

  const auth = (u) => ({ headers: { Authorization: `Bearer ${u.token}` } });

  it('POST /reports returns 201 when submitting a valid report', async () => {
    const r = await api.post('/reports', {
      reportedId: userB.id,
      reason: 'harassment',
      description: 'Being very mean in chat'
    }, auth(userA));
    assert.strictEqual(r.status, 201);
  });

  it('submit report response contains success field', async () => {
    const r = await api.post('/reports', {
      reportedId: userB.id,
      reason: 'spam'
    }, auth(userA));
    assert.strictEqual(r.data.success, true);
  });

  it('submit report returns 400 if reportedId is missing', async () => {
    const r = await api.post('/reports', {
      reason: 'Spam'
    }, auth(userA));
    assert.strictEqual(r.status, 400);
  });

  it('submit report returns 400 if reason is missing', async () => {
    const r = await api.post('/reports', {
      reportedId: userB.id
    }, auth(userA));
    assert.strictEqual(r.status, 400);
  });

  it('submit report returns 401 if unauthenticated', async () => {
    const r = await api.post('/reports', {
      reportedId: userB.id,
      reason: 'Fake Profile'
    });
    assert.strictEqual(r.status, 401);
  });
});
