const WINDOW_MS = 2.5 * 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const SEARCH_CREDITS = 25000;
const MAX_INPUT_TOKENS = 90000;
const SEARCH_PROVIDERS = new Set(['openai', 'xai']);

const MODEL_RATE = Object.freeze({
  'claude-haiku-5-5': Object.freeze({ rate: 1, provider: 'anthropic' }),
  'llama-4-scout': Object.freeze({ rate: 2, provider: 'meta' }),
  'mistral-small-4': Object.freeze({ rate: 2, provider: 'mistral' }),
  'llama-4-maverick': Object.freeze({ rate: 3, provider: 'meta' }),
  'grok-4-3': Object.freeze({ rate: 6, provider: 'xai' }),
  'mistral-large-4': Object.freeze({ rate: 9, provider: 'mistral' }),
  'grok-4-7': Object.freeze({ rate: 13, provider: 'xai' }),
  'gemini-3-7-flash': Object.freeze({ rate: 15, provider: 'google' }),
  'claude-sonnet-5-5': Object.freeze({ rate: 30, provider: 'anthropic' }),
  'claude-fable-5-2': Object.freeze({ rate: 80, provider: 'anthropic' }),
  'gpt-6-3-astra': Object.freeze({ rate: 80, provider: 'openai' }),
});

const PLANS = Object.freeze({
  gratuit: Object.freeze({
    windowCredits: 20000,
    weeklyCredits: 100000,
    maxOutput: 1000,
    search: false,
    models: Object.freeze(['claude-haiku-5-5', 'llama-4-scout', 'mistral-small-4']),
  }),
  standard: Object.freeze({
    windowCredits: 100000,
    weeklyCredits: 1000000,
    maxOutput: 2000,
    search: false,
    models: Object.freeze(['claude-haiku-5-5', 'llama-4-scout', 'mistral-small-4', 'grok-4-3']),
  }),
  pro: Object.freeze({
    windowCredits: 350000,
    weeklyCredits: 3500000,
    maxOutput: 10000,
    search: true,
    models: Object.freeze([
      'claude-haiku-5-5',
      'llama-4-scout',
      'mistral-small-4',
      'llama-4-maverick',
      'grok-4-3',
      'mistral-large-4',
      'grok-4-7',
      'gemini-3-7-flash',
      'claude-sonnet-5-5',
    ]),
  }),
  premium: Object.freeze({
    windowCredits: 900000,
    weeklyCredits: 9000000,
    maxOutput: 10000,
    search: true,
    models: Object.freeze(Object.keys(MODEL_RATE)),
  }),
});

function assertUserId(userId) {
  if (typeof userId !== 'string' || !userId.trim()) {
    throw new Error('Identifiant utilisateur invalide');
  }
}

function assertNow(now) {
  if (!Number.isFinite(now)) {
    throw new Error('Horodatage invalide');
  }
}

function assertNonNegativeInteger(value, label) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} invalide`);
  }
}

function getPlan(plan) {
  const selectedPlan = PLANS[plan];
  if (!selectedPlan) {
    throw new Error('Formule inconnue');
  }
  return selectedPlan;
}

function normalizeUsage(userUsage, now) {
  assertNow(now);
  const usage = {
    windowStart: userUsage?.windowStart ?? now,
    windowUsed: userUsage?.windowUsed ?? 0,
    weekStart: userUsage?.weekStart ?? now,
    weekUsed: userUsage?.weekUsed ?? 0,
  };
  const values = [usage.windowStart, usage.windowUsed, usage.weekStart, usage.weekUsed];
  if (!values.every((value) => Number.isFinite(value)) || usage.windowUsed < 0 || usage.weekUsed < 0) {
    throw new Error('Stockage utilisateur invalide');
  }
  if (now - usage.windowStart >= WINDOW_MS) {
    usage.windowStart = now;
    usage.windowUsed = 0;
  }
  if (now - usage.weekStart >= WEEK_MS) {
    usage.weekStart = now;
    usage.weekUsed = 0;
  }
  return usage;
}

function calculateReservation({ plan, model, inputTokens, useSearch = false }) {
  const selectedPlan = getPlan(plan);
  const modelRate = MODEL_RATE[model];
  if (!modelRate || !selectedPlan.models.includes(model)) {
    throw new Error('Modèle non inclus dans cette formule');
  }
  assertNonNegativeInteger(inputTokens, 'inputTokens');
  if (inputTokens > MAX_INPUT_TOKENS) {
    throw new Error('Historique trop long : à tronquer avant l’appel');
  }
  if (useSearch && (!selectedPlan.search || !SEARCH_PROVIDERS.has(modelRate.provider))) {
    throw new Error('Recherche web indisponible pour ce modèle ou cette formule');
  }
  const searchCost = useSearch ? SEARCH_CREDITS : 0;
  const cost = Math.ceil((inputTokens + selectedPlan.maxOutput) * modelRate.rate + searchCost);
  return { cost, rate: modelRate.rate, selectedPlan };
}

function buildReservation({ userId, plan, model, inputTokens, useSearch = false, now = Date.now(), userUsage }) {
  assertUserId(userId);
  assertNow(now);
  const { cost, rate, selectedPlan } = calculateReservation({ plan, model, inputTokens, useSearch });
  const usage = normalizeUsage(userUsage, now);
  if (usage.weekUsed + cost > selectedPlan.weeklyCredits) {
    throw new Error('Plafond hebdomadaire atteint');
  }
  if (usage.windowUsed + cost > selectedPlan.windowCredits) {
    const resetAt = new Date(usage.windowStart + WINDOW_MS).toISOString();
    const error = new Error(`Quota épuisé, renouvellement à ${resetAt}`);
    error.code = 'WINDOW_QUOTA_EXCEEDED';
    error.resetAt = resetAt;
    throw error;
  }
  const reservation = {
    userId,
    reserved: cost,
    rate,
    windowStart: usage.windowStart,
    weekStart: usage.weekStart,
  };
  const nextUsage = {
    ...usage,
    windowUsed: usage.windowUsed + cost,
    weekUsed: usage.weekUsed + cost,
  };
  return { reservation, usage: nextUsage };
}

function buildSettlement({ reservation, inputTokens = 0, outputTokens = 0, searches = 0, now = Date.now(), userUsage }) {
  if (!reservation || !Number.isInteger(reservation.reserved) || !Number.isInteger(reservation.rate)) {
    throw new Error('Réservation invalide');
  }
  assertUserId(reservation.userId);
  assertNow(now);
  assertNonNegativeInteger(inputTokens, 'inputTokens');
  assertNonNegativeInteger(outputTokens, 'outputTokens');
  assertNonNegativeInteger(searches, 'searches');
  const actual = Math.ceil((inputTokens + outputTokens) * reservation.rate + searches * SEARCH_CREDITS);
  const difference = reservation.reserved - actual;
  const usage = normalizeUsage(userUsage, now);
  const nextUsage = { ...usage };
  if (nextUsage.windowStart === reservation.windowStart) {
    nextUsage.windowUsed = Math.max(0, nextUsage.windowUsed - difference);
  }
  if (nextUsage.weekStart === reservation.weekStart) {
    nextUsage.weekUsed = Math.max(0, nextUsage.weekUsed - difference);
  }
  return { actual, usage: nextUsage };
}

function getRemaining({ userId, plan, now = Date.now(), userUsage }) {
  assertUserId(userId);
  assertNow(now);
  const selectedPlan = getPlan(plan);
  const usage = normalizeUsage(userUsage, now);
  return {
    window: Math.max(0, selectedPlan.windowCredits - usage.windowUsed),
    week: Math.max(0, selectedPlan.weeklyCredits - usage.weekUsed),
    windowResetsAt: new Date(usage.windowStart + WINDOW_MS).toISOString(),
  };
}

module.exports = {
  WINDOW_MS,
  WEEK_MS,
  SEARCH_CREDITS,
  MAX_INPUT_TOKENS,
  MODEL_RATE,
  PLANS,
  assertUserId,
  assertNow,
  buildReservation,
  buildSettlement,
  getRemaining,
};
