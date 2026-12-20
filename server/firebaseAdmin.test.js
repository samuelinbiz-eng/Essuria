const test = require('node:test');

const assert = require('node:assert/strict');

test('getAdminApp initialise Firebase Admin avec le projet configuré', () => {
  process.env.FIREBASE_PROJECT_ID = 'essuria-test';
  const { getAdminApp } = require('./firebaseAdmin');
  const app = getAdminApp();
  assert.equal(app.options.projectId, 'essuria-test');
  assert.equal(getAdminApp(), app);
});
