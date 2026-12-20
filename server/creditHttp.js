const RULE_ERRORS = new Set([
  'inputTokens invalide',
  'Modèle non inclus dans cette formule',
  'Historique trop long : à tronquer avant l’appel',
  'Recherche web indisponible pour ce modèle ou cette formule',
  'Pièces jointes invalides',
  'Pièce jointe invalide',
  'Messages invalides',
  'Message invalide',
  'Le dernier message doit être un message utilisateur',
]);

const QUOTA_ERRORS = new Set(['Plafond hebdomadaire atteint']);

function getCreditHttpError(error) {
  if (error?.code === 'TRIAL_EXPIRED') {
    return {
      status: 403,
      body: { error: error.message, trialEndsAt: error.trialEndsAt ?? null },
    };
  }
  if (error?.code === 'WINDOW_QUOTA_EXCEEDED') {
    return {
      status: 429,
      body: { error: error.message, resetAt: error.resetAt ?? null },
    };
  }
  if (QUOTA_ERRORS.has(error?.message)) {
    return { status: 429, body: { error: error.message } };
  }
  if (RULE_ERRORS.has(error?.message)) {
    return { status: 400, body: { error: error.message } };
  }
  return null;
}

module.exports = { getCreditHttpError };
