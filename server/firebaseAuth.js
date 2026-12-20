function getBearerToken(authorization) {
  if (typeof authorization !== 'string') return null;
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  return token;
}

function createAuthVerifier({ auth }) {
  if (!auth || typeof auth.verifyIdToken !== 'function') {
    throw new Error('Firebase Auth invalide');
  }
  return async function verifyIdToken(idToken) {
    if (typeof idToken !== 'string' || !idToken.trim()) {
      throw new Error('Jeton d’authentification manquant');
    }
    const decoded = await auth.verifyIdToken(idToken);
    if (!decoded || typeof decoded.uid !== 'string' || !decoded.uid) {
      throw new Error('Jeton d’authentification invalide');
    }
    return decoded;
  };
}

module.exports = { getBearerToken, createAuthVerifier };
