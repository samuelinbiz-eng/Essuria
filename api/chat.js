const { authenticateRequest } = require('../server/apiAuth');
const { getFirestore } = require('../server/firebaseAdmin');
const { createFirestoreCreditCounter } = require('../server/firestoreCreditCounter');
const { callAIProvider } = require('../server/aiProvider');
const { PLANS } = require('../server/creditRules');
const { normalizeChatInput, estimateInputTokens } = require('../server/chatUtils');
const { SYSTEM_PROMPT } = require('../server/systemPrompt');
const { getCreditHttpError } = require('../server/creditHttp');
const { sendJson, parseJsonBody } = require('../server/apiUtils');

let defaultCreditCounter;

function getDefaultCreditCounter() {
  if (!defaultCreditCounter) {
    defaultCreditCounter = createFirestoreCreditCounter({ db: getFirestore() });
  }
  return defaultCreditCounter;
}

function createChatHandler({ authenticateRequest: authenticate, getCreditCounter, callAIProvider: callProvider }) {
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
    const { plan = 'gratuit', model, messages, attachments, useSearch = false, groqApiKey } = body;
    if (groqApiKey !== undefined && (typeof groqApiKey !== 'string' || groqApiKey.length > 512)) {
      return sendJson(res, 400, { error: 'Clé API Groq invalide' });
    }
    if (!PLANS[plan]) return sendJson(res, 400, { error: 'Formule inconnue' });
    if (useSearch) return sendJson(res, 400, { error: 'Recherche web non implémentée' });
    let providerMessages;
    try {
      providerMessages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...normalizeChatInput({ messages, attachments }),
      ];
    } catch (error) {
      return sendJson(res, 400, { error: error.message });
    }
    const inputTokens = estimateInputTokens(providerMessages);
    let counter;
    try {
      counter = getCreditCounter();
    } catch {
      return sendJson(res, 500, { error: 'Erreur serveur' });
    }
    let reservation;
    try {
      reservation = await counter.reserve({
        userId: decoded.uid,
        plan,
        model,
        inputTokens,
        useSearch: false,
      });
    } catch (error) {
      const creditError = getCreditHttpError(error);
      if (creditError) return sendJson(res, creditError.status, creditError.body);
      return sendJson(res, 500, { error: 'Erreur serveur' });
    }
    let result;
    try {
      result = await callProvider({
        model,
        messages: providerMessages,
        maxOutput: PLANS[plan].maxOutput,
        groqApiKey,
      });
    } catch {
      try {
        await counter.settle(reservation, { now: Date.now() });
      } catch {}
      return sendJson(res, 503, { error: 'Service IA indisponible' });
    }
    try {
      await counter.settle(reservation, {
        inputTokens: result.usage.inputTokens,
        outputTokens: result.usage.outputTokens,
      });
    } catch {
      return sendJson(res, 500, { error: 'Impossible de finaliser les crédits' });
    }
    let remaining = null;
    try {
      remaining = await counter.remaining(decoded.uid, plan);
    } catch {}
    return sendJson(res, 200, {
      message: result.content,
      usage: result.usage,
      remaining,
    });
  };
}

const handler = createChatHandler({
  authenticateRequest,
  getCreditCounter: getDefaultCreditCounter,
  callAIProvider,
});

module.exports = handler;
module.exports.createChatHandler = createChatHandler;
