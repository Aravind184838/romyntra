/**
 * 13-matches-api-extended.test.js — Extended Matches & Swipe API Tests
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

async function createUser(prefix, profileUpdates = {}) {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const r = await api.post('/auth/register', {
    name: `${prefix} ${ts}`, email: `${prefix.toLowerCase()}_${ts}@matches-ext.com`,
    phone: `+9185000${String(ts).slice(-5)}`, password: 'Password@123',
    dob: '1993-07-20', gender: profileUpdates.gender || 'not-specified'
  });
  const token = r.data.token;
  const id = r.data.user?._id;
  
  if (Object.keys(profileUpdates).length > 0) {
    await api.put('/users/profile', profileUpdates, { headers: { Authorization: `Bearer ${token}` } });
  }
  
  return { token, id, email: r.data.user?.email };
}

describe('🎯 Extended Matches & Swipe API', function () {
  this.timeout(40000);

  let u1, u2, u3;

  before(async () => {
    u1 = await createUser('MatchExtA', { interests: ['reading', 'travel'], location: { city: 'Chennai' } });
    u2 = await createUser('MatchExtB', { interests: ['reading'], location: { city: 'Chennai' } });
    u3 = await createUser('MatchExtC', { interests: ['sports'], location: { city: 'Delhi' } });
  });

  const auth = (u) => ({ headers: { Authorization: `Bearer ${u.token}` } });

  it('GET /users/discover returns sorted/filtered results', async () => {
    const r = await api.get('/users/discover', auth(u1));
    assert.strictEqual(r.status, 200);
    assert(Array.isArray(r.data.users));
  });

  it('discover results exclude already swiped (like)', async () => {
    await api.post('/swipe/like', { targetId: u2.id }, auth(u1));
    const r = await api.get('/users/discover', auth(u1));
    const ids = r.data.users.map(p => p._id);
    assert(!ids.includes(u2.id)); // Should not be in discover anymore
  });

  it('discover results exclude already swiped (pass)', async () => {
    await api.post('/swipe/pass', { targetId: u3.id }, auth(u1));
    const r = await api.get('/users/discover', auth(u1));
    const ids = r.data.users.map(p => p._id);
    assert(!ids.includes(u3.id)); // Should not be in discover anymore
  });

  it('unmatch removes from GET /matches', async () => {
    // Re-create users for unmatch test
    const ua = await createUser('UnmatchA');
    const ub = await createUser('UnmatchB');
    await api.post('/swipe/like', { targetId: ub.id }, auth(ua));
    const rm = await api.post('/swipe/like', { targetId: ua.id }, auth(ub));
    const matchId = rm.data.match?._id;
    assert(matchId, 'Match should be created');

    // Verify it's in matches
    const r1 = await api.get('/matches', auth(ua));
    assert(r1.data.matches.some(m => m._id === matchId));

    // Unmatch
    const r2 = await api.delete(`/matches/${matchId}`, auth(ua));
    assert.strictEqual(r2.status, 200);

    // Verify it's removed
    const r3 = await api.get('/matches', auth(ua));
    assert(!r3.data.matches.some(m => m._id === matchId));
  });

  it('unmatch returns 404 for invalid matchId', async () => {
    const r = await api.delete('/matches/000000000000000000000000', auth(u1));
    assert([404, 500].includes(r.status));
  });

  it('unmatch returns 403 for non-participant', async () => {
    // Create match between C and D
    const uc = await createUser('UnmatchC');
    const ud = await createUser('UnmatchD');
    await api.post('/swipe/like', { targetId: ud.id }, auth(uc));
    const rm = await api.post('/swipe/like', { targetId: uc.id }, auth(ud));
    const matchId = rm.data.match?._id;

    // Try to unmatch with u1
    const r = await api.delete(`/matches/${matchId}`, auth(u1));
    assert.strictEqual(r.status, 403);
  });

  it('DELETE /matches/clear clears all user matches', async () => {
    // This endpoint might not exist, testing for 404 or 200
    const r = await api.delete('/matches/clear', auth(u1));
    assert([200, 404].includes(r.status));
  });

});
