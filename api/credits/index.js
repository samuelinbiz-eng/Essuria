const { getFirestore } = require('../../server/firebaseAdmin');
const { createFirestoreCreditCounter } = require('../../server/firestoreCreditCounter');
const { PLANS } = require('../../server/creditRules');
const { authenticateRequest } = require('../../server/apiAuth');
const { sendJson, getQueryParam } = require('../../server/apiUtils');

let creditCounter;

function getCreditCounter() {
  if (!creditCounter) creditCounter = createFirestoreCreditCounter({ db: getFirestore() });
  return creditCounter;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return sendJson(res, 405, { error: 'Méthode non autorisée' });
  }
  let decoded;
  try {
    decoded = await authenticateRequest(req);
  } catch (error) {
    const status = error.statusCode || 500;
    return sendJson(res, status, { error: status === 500 ? 'Erreur serveur' : error.message });
  }
  const plan = getQueryParam(req, 'plan') || 'gratuit';
  if (!PLANS[plan]) return sendJson(res, 400, { error: 'Formule inconnue' });
  try {
    const remaining = await getCreditCounter().remaining(decoded.uid, plan);
    return sendJson(res, 200, { plan, ...remaining });
  } catch {
    return sendJson(res, 500, { error: 'Impossible de lire les crédits' });
  }
};
