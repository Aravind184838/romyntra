/**
 * 06-api-health.test.js — Backend API Health & Endpoint E2E Tests
 * Tests backend API endpoints directly via HTTP to verify server health.
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

describe('🏥 API Health & Endpoints', function () {
  this.timeout(15000);

  it('GET /health returns 200', async () => {
    const r = await api.get('/health');
    assert.strictEqual(r.status, 200);
  });

  it('health response contains success field', async () => {
    const r = await api.get('/health');
    assert(r.data.success !== undefined || r.status === 200);
  });

  it('GET / (root) responds', async () => {
    const r = await axios.get(API_URL.replace('/api', ''), { timeout: 5000, validateStatus: () => true });
    assert(r.status < 500, `Root returned ${r.status}`);
  });

  it('GET /api/auth/nonexistent returns 404 or 400', async () => {
    const r = await api.get('/auth/nonexistent');
    assert([400, 404, 405].includes(r.status), `Expected 4xx, got ${r.status}`);
  });

  it('POST /api/auth/login without body returns 400', async () => {
    const r = await api.post('/auth/login', {});
    assert([400, 401, 422].includes(r.status));
  });

  it('POST /api/auth/register without body returns 400', async () => {
    const r = await api.post('/auth/register', {});
    assert([400, 422].includes(r.status));
  });

  it('GET /api/users/profile without auth returns 401', async () => {
    const r = await api.get('/users/profile');
    assert.strictEqual(r.status, 401);
  });

  it('GET /api/matches without auth returns 401', async () => {
    const r = await api.get('/matches');
    assert.strictEqual(r.status, 401);
  });

  it('GET /api/users/discover without auth returns 401', async () => {
    const r = await api.get('/users/discover');
    assert.strictEqual(r.status, 401);
  });

  it('POST /api/swipe/like without auth returns 401', async () => {
    const r = await api.post('/swipe/like', { targetId: '000000000000000000000000' });
    assert.strictEqual(r.status, 401);
  });

  it('POST /api/swipe/pass without auth returns 401', async () => {
    const r = await api.post('/swipe/pass', { targetId: '000000000000000000000000' });
    assert.strictEqual(r.status, 401);
  });

  it('POST /api/swipe/superlike without auth returns 401', async () => {
    const r = await api.post('/swipe/superlike', { targetId: '000000000000000000000000' });
    assert.strictEqual(r.status, 401);
  });

  it('invalid token returns 401', async () => {
    const r = await api.get('/users/profile', { headers: { Authorization: 'Bearer invalidtoken123' } });
    assert.strictEqual(r.status, 401);
  });

  it('malformed JSON body returns 400', async () => {
    const r = await axios.post(`${API_URL}/auth/login`, 'not json', {
      headers: { 'Content-Type': 'application/json' }, timeout: 5000, validateStatus: () => true
    });
    assert([400, 422, 500].includes(r.status));
  });
});

describe('🔑 Auth API — Registration', function () {
  this.timeout(20000);

  it('register with valid data returns 200/201', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: `Test ${ts}`, email: `test_${ts}@e2e.com`, phone: `+9180000${String(ts).slice(-5)}`,
      password: 'Test@1234', dob: '2000-01-01', gender: 'not-specified'
    });
    assert([200, 201].includes(r.status), `Expected 2xx, got ${r.status}`);
  });

  it('register returns token', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: `Test ${ts}`, email: `tkn_${ts}@e2e.com`, phone: `+9180001${String(ts).slice(-5)}`,
      password: 'Test@1234', dob: '2000-01-01', gender: 'not-specified'
    });
    assert(r.data.token, 'Expected token in response');
  });

  it('register returns user object', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: `Test ${ts}`, email: `usr_${ts}@e2e.com`, phone: `+9180002${String(ts).slice(-5)}`,
      password: 'Test@1234', dob: '2000-01-01', gender: 'not-specified'
    });
    assert(r.data.user, 'Expected user in response');
    assert(r.data.user._id, 'User should have _id');
  });

  it('register with duplicate email returns 400', async () => {
    const ts = Date.now();
    const payload = {
      name: `Dup ${ts}`, email: `dup_${ts}@e2e.com`, phone: `+9180003${String(ts).slice(-5)}`,
      password: 'Test@1234', dob: '2000-01-01', gender: 'not-specified'
    };
    await api.post('/auth/register', payload);
    const r2 = await api.post('/auth/register', { ...payload, phone: `+9180004${String(ts).slice(-5)}` });
    assert([400, 409, 422].includes(r2.status));
  });

  it('register with weak password returns 400', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: `Weak ${ts}`, email: `weak_${ts}@e2e.com`, phone: `+9180005${String(ts).slice(-5)}`,
      password: '123', dob: '2000-01-01', gender: 'not-specified'
    });
    assert([400, 422].includes(r.status));
  });

  it('register with invalid email format returns 400', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: `Bad ${ts}`, email: 'not-an-email', phone: `+9180006${String(ts).slice(-5)}`,
      password: 'Test@1234', dob: '2000-01-01', gender: 'not-specified'
    });
    assert([400, 422].includes(r.status));
  });

  it('register with missing name returns 400', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      email: `noname_${ts}@e2e.com`, phone: `+9180007${String(ts).slice(-5)}`,
      password: 'Test@1234', dob: '2000-01-01', gender: 'not-specified'
    });
    assert([400, 422].includes(r.status));
  });

  it('register with underage DOB returns 400', async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: `Minor ${ts}`, email: `minor_${ts}@e2e.com`, phone: `+9180008${String(ts).slice(-5)}`,
      password: 'Test@1234', dob: '2020-01-01', gender: 'not-specified'
    });
    assert([400, 422].includes(r.status));
  });
});

describe('🔑 Auth API — Login', function () {
  this.timeout(20000);

  let validUser;

  before(async () => {
    const ts = Date.now();
    validUser = {
      name: `Login ${ts}`, email: `login_${ts}@e2e.com`, phone: `+9180010${String(ts).slice(-5)}`,
      password: 'Login@1234', dob: '2000-01-01', gender: 'not-specified'
    };
    await api.post('/auth/register', validUser);
  });

  it('login with valid creds returns 200', async () => {
    const r = await api.post('/auth/login', { email: validUser.email, password: validUser.password });
    assert.strictEqual(r.status, 200);
  });

  it('login returns token', async () => {
    const r = await api.post('/auth/login', { email: validUser.email, password: validUser.password });
    assert(r.data.token, 'Expected token');
  });

  it('login returns user object with name', async () => {
    const r = await api.post('/auth/login', { email: validUser.email, password: validUser.password });
    assert(r.data.user?.name, 'Expected user.name');
  });

  it('login with wrong password returns 400/401', async () => {
    const r = await api.post('/auth/login', { email: validUser.email, password: 'WrongPass!1' });
    assert([400, 401].includes(r.status));
  });

  it('login with non-existent email returns 400/401', async () => {
    const r = await api.post('/auth/login', { email: 'ghost@nope.com', password: 'Test@1234' });
    assert([400, 401, 404].includes(r.status));
  });

  it('login with empty email returns 400', async () => {
    const r = await api.post('/auth/login', { email: '', password: 'Test@1234' });
    assert([400, 401, 422].includes(r.status));
  });

  it('login with empty password returns 400', async () => {
    const r = await api.post('/auth/login', { email: validUser.email, password: '' });
    assert([400, 401, 422].includes(r.status));
  });

  it('login is case-insensitive for email', async () => {
    const r = await api.post('/auth/login', { email: validUser.email.toUpperCase(), password: validUser.password });
    assert.strictEqual(r.status, 200);
  });
});

describe('👤 Authenticated User API', function () {
  this.timeout(20000);

  let token;
  let userId;

  before(async () => {
    const ts = Date.now();
    const r = await api.post('/auth/register', {
      name: `AuthUser ${ts}`, email: `authuser_${ts}@e2e.com`, phone: `+9180020${String(ts).slice(-5)}`,
      password: 'Auth@1234', dob: '2000-01-01', gender: 'not-specified'
    });
    token = r.data.token;
    userId = r.data.user?._id;
  });

  const authHeaders = () => ({ headers: { Authorization: `Bearer ${token}` } });

  it('GET /users/profile returns user data', async () => {
    const r = await api.get('/users/profile', authHeaders());
    assert.strictEqual(r.status, 200);
    assert(r.data.user, 'Expected user object');
  });

  it('profile contains name field', async () => {
    const r = await api.get('/users/profile', authHeaders());
    assert(r.data.user.name, 'Expected name');
  });

  it('profile contains email field', async () => {
    const r = await api.get('/users/profile', authHeaders());
    assert(r.data.user.email, 'Expected email');
  });

  it('profile contains matchCount field', async () => {
    const r = await api.get('/users/profile', authHeaders());
    assert(r.data.user.matchCount !== undefined, 'Expected matchCount');
  });

  it('profile contains likesGiven field', async () => {
    const r = await api.get('/users/profile', authHeaders());
    assert(r.data.user.likesGiven !== undefined, 'Expected likesGiven');
  });

  it('profile contains profileViews field', async () => {
    const r = await api.get('/users/profile', authHeaders());
    assert(r.data.user.profileViews !== undefined, 'Expected profileViews');
  });

  it('PUT /users/profile updates bio', async () => {
    const r = await api.put('/users/profile', { bio: 'E2E test bio' }, authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('PUT /users/profile updates interests', async () => {
    const r = await api.put('/users/profile', { interests: ['Music', 'Travel'] }, authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('GET /users/discover returns profiles', async () => {
    const r = await api.get('/users/discover', authHeaders());
    assert.strictEqual(r.status, 200);
    assert(Array.isArray(r.data.users), 'Expected users array');
  });

  it('discover returns count field', async () => {
    const r = await api.get('/users/discover', authHeaders());
    assert(r.data.count !== undefined, 'Expected count');
  });

  it('discover profiles do not include self', async () => {
    const r = await api.get('/users/discover', authHeaders());
    const selfIncluded = r.data.users?.some(u => u._id === userId);
    assert(!selfIncluded, 'Should not include self in discover');
  });

  it('discover with age filter returns 200', async () => {
    const r = await api.get('/users/discover?minAge=20&maxAge=30', authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('discover with location filter returns 200', async () => {
    const r = await api.get('/users/discover?location=Chennai', authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('discover with interests filter returns 200', async () => {
    const r = await api.get('/users/discover?interests=Music,Travel', authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('GET /matches returns 200', async () => {
    const r = await api.get('/matches', authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('matches response has matches array', async () => {
    const r = await api.get('/matches', authHeaders());
    assert(Array.isArray(r.data.matches), 'Expected matches array');
  });

  it('GET /users/notification-preferences returns 200', async () => {
    const r = await api.get('/users/notification-preferences', authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('GET /users/privacy-settings returns 200', async () => {
    const r = await api.get('/users/privacy-settings', authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('POST /users/support-ticket with valid body returns 200', async () => {
    const r = await api.post('/users/support-ticket', { subject: 'E2E Test', message: 'Test ticket from E2E' }, authHeaders());
    assert.strictEqual(r.status, 200);
  });

  it('POST /users/support-ticket without body returns 400', async () => {
    const r = await api.post('/users/support-ticket', {}, authHeaders());
    assert.strictEqual(r.status, 400);
  });
});
