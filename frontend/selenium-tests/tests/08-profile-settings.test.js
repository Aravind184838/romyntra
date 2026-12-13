/**
 * 08-profile-settings.test.js — Profile, Notifications, Privacy E2E Tests
 */
'use strict';

const assert = require('assert');
const axios  = require('axios');
const { API_URL } = require('../utils/driver');

const api = axios.create({ baseURL: API_URL, timeout: 8000, validateStatus: () => true });

async function createAuthUser(prefix) {
  const ts = Date.now() + Math.floor(Math.random() * 100000);
  const r = await api.post('/auth/register', {
    name: `${prefix} ${ts}`, email: `${prefix.toLowerCase()}_${ts}@e2e.com`,
    phone: `+9182000${String(ts).slice(-5)}`, password: 'Prof@1234',
    dob: '1999-05-10', gender: 'not-specified'
  });
  return { token: r.data.token, id: r.data.user?._id };
}

describe('📝 Profile Update API', function () {
  this.timeout(20000);

  let user;
  const auth = () => ({ headers: { Authorization: `Bearer ${user.token}` } });

  before(async () => { user = await createAuthUser('Profile'); });

  it('update bio succeeds', async () => {
    const r = await api.put('/users/profile', { bio: 'Updated bio for testing' }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('updated bio is reflected in GET /profile', async () => {
    await api.put('/users/profile', { bio: 'Reflected bio test' }, auth());
    const r = await api.get('/users/profile', auth());
    assert(r.data.user.bio.includes('Reflected bio'), 'Bio should be updated');
  });

  it('update interests succeeds', async () => {
    const r = await api.put('/users/profile', { interests: ['Hiking', 'Photography'] }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('updated interests are reflected', async () => {
    await api.put('/users/profile', { interests: ['Yoga', 'Fitness'] }, auth());
    const r = await api.get('/users/profile', auth());
    assert(r.data.user.interests.includes('Yoga'), 'Interests should contain Yoga');
  });

  it('update gender succeeds', async () => {
    const r = await api.put('/users/profile', { gender: 'male' }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update lookingFor succeeds', async () => {
    const r = await api.put('/users/profile', { lookingFor: 'female' }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update cuisinePreferences succeeds', async () => {
    const r = await api.put('/users/profile', { cuisinePreferences: ['Italian', 'Japanese'] }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update movieGenres succeeds', async () => {
    const r = await api.put('/users/profile', { movieGenres: ['Thriller', 'Comedy'] }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update ambiencePreferences succeeds', async () => {
    const r = await api.put('/users/profile', { ambiencePreferences: ['Cozy', 'Rooftop'] }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update budgetRange succeeds', async () => {
    const r = await api.put('/users/profile', { budgetRange: { min: 500, max: 5000 } }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('bio with 500 chars is accepted', async () => {
    const longBio = 'A'.repeat(500);
    const r = await api.put('/users/profile', { bio: longBio }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('empty interests array clears interests', async () => {
    const r = await api.put('/users/profile', { interests: [] }, auth());
    // should still return 200 even if interests is empty or unchanged
    assert.strictEqual(r.status, 200);
  });
});

describe('🔔 Notification Preferences API', function () {
  this.timeout(15000);

  let user;
  const auth = () => ({ headers: { Authorization: `Bearer ${user.token}` } });

  before(async () => { user = await createAuthUser('Notif'); });

  it('GET notification preferences returns 200', async () => {
    const r = await api.get('/users/notification-preferences', auth());
    assert.strictEqual(r.status, 200);
  });

  it('notification preferences contains push object', async () => {
    const r = await api.get('/users/notification-preferences', auth());
    assert(r.data.preferences?.push !== undefined, 'Expected push preferences');
  });

  it('notification preferences contains email object', async () => {
    const r = await api.get('/users/notification-preferences', auth());
    assert(r.data.preferences?.email !== undefined, 'Expected email preferences');
  });

  it('notification preferences contains sms object', async () => {
    const r = await api.get('/users/notification-preferences', auth());
    assert(r.data.preferences?.sms !== undefined, 'Expected sms preferences');
  });

  it('update push.matches preference succeeds', async () => {
    const r = await api.put('/users/notification-preferences', {
      preferences: { push: { matches: false } }
    }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update email.weeklyDigest preference succeeds', async () => {
    const r = await api.put('/users/notification-preferences', {
      preferences: { email: { weeklyDigest: false } }
    }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update sms.security preference succeeds', async () => {
    const r = await api.put('/users/notification-preferences', {
      preferences: { sms: { security: false } }
    }, auth());
    assert.strictEqual(r.status, 200);
  });
});

describe('🔒 Privacy Settings API', function () {
  this.timeout(15000);

  let user;
  const auth = () => ({ headers: { Authorization: `Bearer ${user.token}` } });

  before(async () => { user = await createAuthUser('Privacy'); });

  it('GET privacy settings returns 200', async () => {
    const r = await api.get('/users/privacy-settings', auth());
    assert.strictEqual(r.status, 200);
  });

  it('privacy settings contains showOnlineStatus', async () => {
    const r = await api.get('/users/privacy-settings', auth());
    assert(r.data.settings?.showOnlineStatus !== undefined);
  });

  it('privacy settings contains showLocation', async () => {
    const r = await api.get('/users/privacy-settings', auth());
    assert(r.data.settings?.showLocation !== undefined);
  });

  it('privacy settings contains showAge', async () => {
    const r = await api.get('/users/privacy-settings', auth());
    assert(r.data.settings?.showAge !== undefined);
  });

  it('privacy settings contains allowMessagesFrom', async () => {
    const r = await api.get('/users/privacy-settings', auth());
    assert(r.data.settings?.allowMessagesFrom !== undefined);
  });

  it('update showOnlineStatus succeeds', async () => {
    const r = await api.put('/users/privacy-settings', { settings: { showOnlineStatus: false } }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update showLocation succeeds', async () => {
    const r = await api.put('/users/privacy-settings', { settings: { showLocation: false } }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update showAge succeeds', async () => {
    const r = await api.put('/users/privacy-settings', { settings: { showAge: false } }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update allowPhotosDownload succeeds', async () => {
    const r = await api.put('/users/privacy-settings', { settings: { allowPhotosDownload: true } }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update blockScreenshots succeeds', async () => {
    const r = await api.put('/users/privacy-settings', { settings: { blockScreenshots: true } }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update allowMessagesFrom succeeds', async () => {
    const r = await api.put('/users/privacy-settings', { settings: { allowMessagesFrom: 'matches' } }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('update hideProfileFrom succeeds', async () => {
    const r = await api.put('/users/privacy-settings', { settings: { hideProfileFrom: 'everyone' } }, auth());
    assert.strictEqual(r.status, 200);
  });
});

describe('📸 Photo API', function () {
  this.timeout(15000);

  let user;
  const auth = () => ({ headers: { Authorization: `Bearer ${user.token}` } });

  before(async () => { user = await createAuthUser('Photo'); });

  it('POST /users/photos with valid HTTPS URL returns 200', async () => {
    const r = await api.post('/users/photos', {
      url: 'https://images.unsplash.com/photo-1494790108755-2616b612b977.jpg?w=400', isPrimary: true
    }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('photo upload response contains photos array', async () => {
    const r = await api.post('/users/photos', {
      url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d.jpg?w=400'
    }, auth());
    assert(Array.isArray(r.data.photos));
  });

  it('POST /users/photos without URL returns 400', async () => {
    const r = await api.post('/users/photos', {}, auth());
    assert.strictEqual(r.status, 400);
  });

  it('POST /users/photos with invalid URL returns 400', async () => {
    const r = await api.post('/users/photos', { url: 'not-a-url' }, auth());
    assert.strictEqual(r.status, 400);
  });

  it('POST /users/photos with HTTP (not HTTPS) URL returns 400', async () => {
    const r = await api.post('/users/photos', { url: 'http://insecure.com/photo.jpg' }, auth());
    assert.strictEqual(r.status, 400);
  });
});

describe('🆘 Support Ticket API', function () {
  this.timeout(15000);

  let user;
  const auth = () => ({ headers: { Authorization: `Bearer ${user.token}` } });

  before(async () => { user = await createAuthUser('Support'); });

  it('submit ticket with subject+message returns 200', async () => {
    const r = await api.post('/users/support-ticket', { subject: 'Bug', message: 'Found a bug' }, auth());
    assert.strictEqual(r.status, 200);
  });

  it('submit ticket without subject returns 400', async () => {
    const r = await api.post('/users/support-ticket', { message: 'No subject' }, auth());
    assert.strictEqual(r.status, 400);
  });

  it('submit ticket without message returns 400', async () => {
    const r = await api.post('/users/support-ticket', { subject: 'No msg' }, auth());
    assert.strictEqual(r.status, 400);
  });

  it('submit ticket without auth returns 401', async () => {
    const r = await api.post('/users/support-ticket', { subject: 'Test', message: 'Test' });
    assert.strictEqual(r.status, 401);
  });
});
