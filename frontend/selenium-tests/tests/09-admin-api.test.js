/**
 * 09-admin-api.test.js — Admin API E2E Tests
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

async function createAdmin(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const r = await api.post('/auth/register', {
    name: `${prefix} ${ts}`, email: `${prefix.toLowerCase()}_${ts}@admin.com`,
    phone: `+9180000${String(ts).slice(-5)}`, password: 'Admin@1234',
    dob: '1990-01-01', gender: 'not-specified'
  });
  
  // Need to make it admin in a real scenario, but since we can't easily update role via API without admin,
  // we might test unauthorized access first, or rely on the seed admin.
  // The seed admin is admin@romyntra.com / Admin@123
  return { token: r.data.token, id: r.data.user?._id, email: r.data.user?.email };
}

async function getSeedAdminToken() {
  const r = await api.post('/auth/login', {
    email: 'admin@romyntra.com',
    password: 'Admin@123'
  });
  return r.data.token;
}

describe('🛡️ Admin API', function () {
  this.timeout(30000);

  let userA, adminToken;

  before(async () => {
    userA = await createAdmin('RegularUser');
    adminToken = await getSeedAdminToken();
  });

  const auth = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

  it('GET /admin/analytics returns 401 for unauthenticated', async () => {
    const r = await api.get('/admin/analytics');
    assert.strictEqual(r.status, 401);
  });

  it('GET /admin/analytics returns 403 for regular user', async () => {
    const r = await api.get('/admin/analytics', auth(userA.token));
    assert.strictEqual(r.status, 403);
  });

  it('GET /admin/analytics returns 200 for admin', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/analytics', auth(adminToken));
    assert.strictEqual(r.status, 200);
  });

  it('GET /admin/analytics contains analytics object', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/analytics', auth(adminToken));
    assert(r.data.analytics);
  });

  it('GET /admin/analytics contains totalUsers count', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/analytics', auth(adminToken));
    assert(typeof r.data.analytics.totalUsers === 'number');
  });

  it('GET /admin/analytics contains totalMatches count', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/analytics', auth(adminToken));
    assert(typeof r.data.analytics.totalMatches === 'number');
  });

  it('GET /admin/analytics contains totalMessages count', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/analytics', auth(adminToken));
    assert(typeof r.data.analytics.totalMessages === 'number');
  });

  it('GET /admin/users returns 200 for admin', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/users', auth(adminToken));
    assert.strictEqual(r.status, 200);
  });

  it('GET /admin/users contains users array', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/users', auth(adminToken));
    assert(Array.isArray(r.data.users));
  });

  it('GET /admin/users supports pagination', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/users?page=1&limit=2', auth(adminToken));
    assert(r.data.users.length <= 2);
    assert(r.data.pagination);
  });

  it('GET /admin/users supports search query', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/users?search=demo', auth(adminToken));
    assert.strictEqual(r.status, 200);
  });

  it('GET /admin/reports returns 200 for admin', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/reports', auth(adminToken));
    assert.strictEqual(r.status, 200);
  });

  it('GET /admin/reports contains reports array', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/reports', auth(adminToken));
    assert(Array.isArray(r.data.reports));
  });

  it('GET /admin/export/users returns 200 and spreadsheet content type', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/export/users', auth(adminToken));
    assert.strictEqual(r.status, 200);
    assert.match(r.headers['content-type'], /spreadsheetml/);
  });

  it('GET /admin/export-csv/users returns 200 and csv content type', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/export-csv/users', auth(adminToken));
    assert.strictEqual(r.status, 200);
    assert.match(r.headers['content-type'], /csv/);
  });
  
  it('GET /admin/export/invalid returns 400', async () => {
    if (!adminToken) return this.skip();
    const r = await api.get('/admin/export/invalid', auth(adminToken));
    assert.strictEqual(r.status, 400);
  });

  it('PUT /admin/users/:id/restrict restricts user', async () => {
    if (!adminToken) return this.skip();
    const r = await api.put(`/admin/users/${userA.id}/restrict`, { restrict: true, reason: 'Test' }, auth(adminToken));
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.data.user.isRestricted, true);
  });

  it('PUT /admin/users/:id/restrict unrestricts user', async () => {
    if (!adminToken) return this.skip();
    const r = await api.put(`/admin/users/${userA.id}/restrict`, { restrict: false }, auth(adminToken));
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.data.user.isRestricted, false);
  });

  it('DELETE /admin/users/:id deletes user', async () => {
    if (!adminToken) return this.skip();
    const u = await createAdmin('ToDelete');
    const r = await api.delete(`/admin/users/${u.id}`, auth(adminToken));
    assert.strictEqual(r.status, 200);
  });
});
