const { getFirestore } = require('../../server/firebaseAdmin');
const { createFirestoreCreditCounter } = require('../../server/firestoreCreditCounter');
const { PLANS } = require('../../server/creditRules');
const { authenticateRequest } = require('../../server/apiAuth');
const { sendJson, parseJsonBody } = require('../../server/apiUtils');

const RULE_ERRORS = new Set([
  'inputTokens invalide',
  'Modèle non inclus dans cette formule',
  'Historique trop long : à tronquer avant l’appel',
  'Recherche web indisponible pour ce modèle ou cette formule',
  'Plafond hebdomadaire atteint',
]);

let creditCounter;

function getCreditCounter() {
  if (!creditCounter) creditCounter = createFirestoreCreditCounter({ db: getFirestore() });
  return creditCounter;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return sendJson(res, 405, { error: 'Méthode non autorisée' });
  }
  let decoded;
  try {
    decoded = await authenticateRequest(req);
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
  const { plan, model, inputTokens, useSearch = false } = body;
  if (!PLANS[plan]) return sendJson(res, 400, { error: 'Formule inconnue' });
  try {
    const result = await getCreditCounter().checkReservation({
      userId: decoded.uid,
      plan,
      model,
      inputTokens,
      useSearch,
    });
    return sendJson(res, 200, result);
  } catch (error) {
    if (error.code === 'WINDOW_QUOTA_EXCEEDED' || RULE_ERRORS.has(error.message)) {
      return sendJson(res, 400, { error: error.message, resetAt: error.resetAt ?? null });
    }
    return sendJson(res, 500, { error: 'Erreur serveur' });
  }
};
