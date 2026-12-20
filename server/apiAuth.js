const { getAuth } = require('./firebaseAdmin');
const { createAuthVerifier, getBearerToken } = require('./firebaseAuth');
const { httpError } = require('./apiUtils');

let verifyIdToken;

async function authenticateRequest(req) {
  const idToken = getBearerToken(req.headers.authorization);
  if (!idToken) throw httpError(401, 'Jeton Bearer manquant');
  if (!verifyIdToken) verifyIdToken = createAuthVerifier({ auth: getAuth() });
  try {
    return await verifyIdToken(idToken);
  } catch {
    throw httpError(401, 'Authentification invalide');
  }
}

module.exports = { authenticateRequest };
