/**
 * 14-auth-api-extended.test.js — Extended Auth & OTP API Tests
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

async function createAuthUser(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const r = await api.post('/auth/register', {
    name: `${prefix} ${ts}`, email: `${prefix.toLowerCase()}_${ts}@auth-ext.com`,
    phone: `+9186000${String(ts).slice(-5)}`, password: 'Password@123',
    dob: '1995-02-15', gender: 'not-specified'
  });
  return r.data;
}

describe('🔐 Extended Auth & OTP API', function () {
  this.timeout(40000);

  let userAData;

  before(async () => {
    userAData = await createAuthUser('AuthExtA');
  });

  const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

  // 1-10: Login variations
  it('POST /auth/login handles mixed case emails', async () => {
    const r = await api.post('/auth/login', {
      email: userAData.user.email.toUpperCase(),
      password: 'Password@123'
    });
    assert.strictEqual(r.status, 200);
    assert(r.data.token);
  });

  it('POST /auth/login returns 401 with wrong password', async () => {
    const r = await api.post('/auth/login', {
      email: userAData.user.email,
      password: 'wrongpassword'
    });
    assert.strictEqual(r.status, 401);
  });

  it('POST /auth/login returns 401 for non-existent email', async () => {
    const r = await api.post('/auth/login', {
      email: 'doesnotexist123987@test.com',
      password: 'Password123'
    });
    assert.strictEqual(r.status, 401);
  });

  it('POST /auth/login locks account after 5 failed attempts', async () => {
    const uData = await createAuthUser('LockMe');
    
    // 5 failed attempts
    for (let i = 0; i < 5; i++) {
      await api.post('/auth/login', { email: uData.user.email, password: 'wrongpassword' });
    }
    
    // 6th attempt should return 429 Too Many Requests
    const r = await api.post('/auth/login', { email: uData.user.email, password: 'wrongpassword' });
    assert.strictEqual(r.status, 429);
    assert(r.data.message.toLowerCase().includes('lock'));
  });

  it('POST /auth/login blocked account still returns 429 with correct password', async () => {
    const uData = await createAuthUser('LockMeToo');
    for (let i = 0; i < 5; i++) {
      await api.post('/auth/login', { email: uData.user.email, password: 'wrongpassword' });
    }
    const r = await api.post('/auth/login', { email: uData.user.email, password: 'Password@123' });
    assert.strictEqual(r.status, 429);
  });

  // 11-20: Register validations
  it('POST /auth/register rejects empty string fields', async () => {
    const r = await api.post('/auth/register', {
      name: '', email: 'test@empty.com', phone: '+919999999999',
      password: 'Password@123', dob: '1995-02-15', gender: 'male'
    });
    assert.strictEqual(r.status, 400);
  });

  it('POST /auth/register rejects missing dob', async () => {
    const r = await api.post('/auth/register', {
      name: 'Test', email: 'test_nodob@test.com', password: 'Password@123', gender: 'male'
    });
    assert.strictEqual(r.status, 400);
  });

  it('POST /auth/register rejects missing gender', async () => {
    const r = await api.post('/auth/register', {
      name: 'Test', email: 'test_nogender@test.com', password: 'Password@123', dob: '1995-02-15'
    });
    assert.strictEqual(r.status, 400);
  });

  it('POST /auth/register handles missing phone gracefully', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: 'Test NoPhone', email: `nophone_${ts}@test.com`,
      password: 'Password@123', dob: '1995-02-15', gender: 'male'
    });
    assert.strictEqual(r.status, 201);
  });

  // 21-25: OTP
  it('POST /auth/send-otp returns 200 with valid email', async () => {
    const r = await api.post('/auth/send-otp', { email: userAData.user.email });
    assert.strictEqual(r.status, 200);
  });

  it('POST /auth/send-otp returns 200 with valid phone', async () => {
    const r = await api.post('/auth/send-otp', { phone: userAData.user.phone });
    assert.strictEqual(r.status, 200);
  });

  it('POST /auth/send-otp returns 400 if both email and phone missing', async () => {
    const r = await api.post('/auth/send-otp', {});
    assert.strictEqual(r.status, 400);
  });

  it('POST /auth/send-otp returns 200 for non-existent email (security: no information leakage)', async () => {
    const r = await api.post('/auth/send-otp', { email: 'fake_doesnt_exist_123@demo.com' });
    assert.strictEqual(r.status, 200);
  });

});
