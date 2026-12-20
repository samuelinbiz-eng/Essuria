const { authenticateRequest } = require('../server/apiAuth');
const { sendJson } = require('../server/apiUtils');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Méthode non autorisée' });
  }
  try {
    const decoded = await authenticateRequest(req);
    return sendJson(res, 200, { uid: decoded.uid, email: decoded.email ?? null });
  } catch (error) {
    const status = error.statusCode || 500;
    return sendJson(res, status, { error: status === 500 ? 'Erreur serveur' : error.message });
  }
};
