const { authenticateRequest } = require('../server/apiAuth');
const { getFirestore } = require('../server/firebaseAdmin');
const { createFirestoreCreditCounter } = require('../server/firestoreCreditCounter');
const { callAIProvider, GROQ_MODEL_ID } = require('../server/aiProvider');
const { PLANS } = require('../server/creditRules');
const { normalizeChatInput, estimateInputTokens } = require('../server/chatUtils');
const { FILE_AGENT_PROMPT, GENERAL_PROMPT } = require('../server/systemPrompt');
const { agentTools, runAgent } = require('../server/agent');
const { hasExplicitFileReference, mergeFileOperations, parseFileOperations } = require('../fileOperationsUtils');
const { normalizeAssistantContent } = require('../responseUtils');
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
    let body;
    try {
      body = await parseJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Corps JSON invalide' });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendJson(res, 400, { error: 'Corps JSON invalide' });
    }
    const { plan = 'gratuit', model, messages, attachments, useSearch = false, groqApiKey } = body;
    if (groqApiKey !== undefined && (typeof groqApiKey !== 'string' || groqApiKey.length > 512)) {
      return sendJson(res, 400, { error: 'Clé API Groq invalide' });
    }
    if (!PLANS[plan]) return sendJson(res, 400, { error: 'Formule inconnue' });
    if (useSearch) return sendJson(res, 400, { error: 'Recherche web non implémentée' });
    const isGroqRequest = model === GROQ_MODEL_ID;
    const normalizedGroqApiKey = typeof groqApiKey === 'string' ? groqApiKey.trim() : groqApiKey;
    const canUseGuestGroq = isGroqRequest && Boolean(normalizedGroqApiKey);
    let decoded = null;
    if (!canUseGuestGroq || req.headers.authorization) {
      try {
        decoded = await authenticate(req);
      } catch (error) {
        if (!canUseGuestGroq) {
          const status = error.statusCode || 500;
          return sendJson(res, status, { error: status === 500 ? 'Erreur serveur' : error.message });
        }
      }
    }
    if (!decoded && !canUseGuestGroq) {
      return sendJson(res, 401, { error: 'Authentification requise' });
    }
    const isGuestGroq = !decoded && canUseGuestGroq;
    let providerMessages;
    let hasFileContext = false;
    try {
      const normalizedMessages = normalizeChatInput({ messages, attachments });
      hasFileContext = (Array.isArray(attachments) && attachments.length > 0)
        || hasExplicitFileReference(normalizedMessages[normalizedMessages.length - 1].content);
      providerMessages = [
        { role: 'system', content: hasFileContext ? FILE_AGENT_PROMPT : GENERAL_PROMPT },
        ...normalizedMessages,
      ];
    } catch (error) {
      return sendJson(res, 400, { error: error.message });
    }
    const inputTokens = estimateInputTokens(providerMessages);
    let counter;
    let reservation;
    if (!isGuestGroq) {
      try {
        counter = getCreditCounter();
      } catch {
        return sendJson(res, 500, { error: 'Erreur serveur' });
      }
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
    }
    let result;
    try {
      const maxOutput = isGuestGroq ? PLANS.gratuit.maxOutput : PLANS[plan].maxOutput;
      result = hasFileContext
        ? await runAgent({
          callProvider,
          model,
          messages: providerMessages,
          maxOutput,
          groqApiKey: normalizedGroqApiKey,
          attachments: attachments || [],
          tools: agentTools,
        })
        : await callProvider({
          model,
          messages: providerMessages,
          maxOutput,
          groqApiKey: normalizedGroqApiKey,
        });
    } catch {
      if (!isGuestGroq) {
        try {
          await counter.settle(reservation, { now: Date.now() });
        } catch {}
      }
      return sendJson(res, 503, { error: 'Service IA indisponible' });
    }
    let remaining = null;
    if (!isGuestGroq) {
      try {
        await counter.settle(reservation, {
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
        });
      } catch {
        return sendJson(res, 500, { error: 'Impossible de finaliser les crédits' });
      }
      try {
        remaining = await counter.remaining(decoded.uid, plan);
      } catch {}
    }
    return sendJson(res, 200, {
      message: normalizeAssistantContent(result.content),
      fileOperations: mergeFileOperations(result.operations || [], parseFileOperations(result.content)),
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
