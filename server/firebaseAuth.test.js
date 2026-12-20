const test = require('node:test');

const assert = require('node:assert/strict');

const { getBearerToken, createAuthVerifier } = require('./firebaseAuth');

test('getBearerToken extrait le jeton Bearer', () => {
  assert.equal(getBearerToken('Bearer valid-token'), 'valid-token');
  assert.equal(getBearerToken('Basic valid-token'), null);
  assert.equal(getBearerToken(undefined), null);
});

test('createAuthVerifier retourne le jeton décodé', async () => {
  const auth = {
    async verifyIdToken(idToken) {
      assert.equal(idToken, 'valid-token');
      return { uid: 'user-1', email: 'user@example.com' };
    },
  };
  const verifyIdToken = createAuthVerifier({ auth });
  assert.deepEqual(await verifyIdToken('valid-token'), { uid: 'user-1', email: 'user@example.com' });
});

test('createAuthVerifier refuse un jeton sans identifiant', async () => {
  const auth = { async verifyIdToken() { return {}; } };
  const verifyIdToken = createAuthVerifier({ auth });
  await assert.rejects(verifyIdToken('invalid-token'), /Jeton d’authentification invalide/);
});

test('createAuthVerifier refuse un jeton manquant', async () => {
  const auth = { async verifyIdToken() { return { uid: 'user-1' }; } };
  const verifyIdToken = createAuthVerifier({ auth });
  await assert.rejects(verifyIdToken(''), /Jeton d’authentification manquant/);
});
