const { authenticateRequest } = require('../server/apiAuth');
const { getFirestore } = require('../server/firebaseAdmin');
const { sendJson, parseJsonBody } = require('../server/apiUtils');

function createReportHandler({ authenticateRequest: authenticate, getDb, now = () => new Date() }) {
  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return sendJson(res, 405, { error: 'Méthode non autorisée' });
    }
    let decoded;
    try {
      decoded = await authenticate(req);
    } catch (error) {
      const status = error.statusCode || 500;
      return sendJson(res, status, { error: status === 500 ? 'Erreur serveur' : error.message });
    }
    let body;
    try {
      body = await parseJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Corps JSON invalide' });
    }
    const { prompt, response, model } = body;
    if (typeof prompt !== 'string' || typeof response !== 'string' || !response.trim()) {
      return sendJson(res, 400, { error: 'Prompt ou réponse invalide' });
    }
    if (prompt.length > 50000 || response.length > 100000) {
      return sendJson(res, 400, { error: 'Contenu trop long' });
    }
    if (model != null && (typeof model !== 'string' || model.length > 100)) {
      return sendJson(res, 400, { error: 'Modèle invalide' });
    }
    try {
      const db = getDb();
      await db.collection('reports').add({
        userId: decoded.uid,
        prompt: prompt.trim(),
        response: response.trim(),
        model: model || null,
        createdAt: now(),
      });
    } catch {
      return sendJson(res, 500, { error: 'Erreur serveur' });
    }
    return sendJson(res, 201, { ok: true });
  };
}

const handler = createReportHandler({ authenticateRequest, getDb: getFirestore });

module.exports = handler;
module.exports.createReportHandler = createReportHandler;
