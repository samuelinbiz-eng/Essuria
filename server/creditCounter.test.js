const test = require('node:test');

const assert = require('node:assert/strict');

const {
  reserve,
  settle,
  remaining,
  PLANS,
  MODEL_RATE,
  WINDOW_MS,
  WEEK_MS,
  DAY_MS,
  SEARCH_CREDITS,
  MAX_INPUT_TOKENS,
} = require('./creditCounter');

const NOW = 1700000000000;

let sequence = 0;

function nextUserId() {
  sequence += 1;
  return `test-user-${sequence}`;
}

function reserveGratuit(userId, inputTokens, now) {
  return reserve({ userId, plan: 'gratuit', model: 'claude-haiku-5-5', inputTokens, now });
}

test('les quotas et les modèles sont cohérents', () => {
  assert.equal(PLANS.gratuit.windowCredits, 20000);
  assert.equal(PLANS.standard.windowCredits, 100000);
  assert.equal(PLANS.pro.windowCredits, 350000);
  assert.equal(PLANS.premium.windowCredits, 900000);
  assert.equal(PLANS.gratuit.weeklyCredits, 100000);
  assert.equal(PLANS.standard.weeklyCredits, 1000000);
  assert.equal(PLANS.pro.weeklyCredits, 3500000);
  assert.equal(PLANS.premium.weeklyCredits, 9000000);
  assert.equal(PLANS.gratuit.maxOutput, 1000);
  assert.equal(PLANS.standard.maxOutput, 2000);
  assert.equal(PLANS.pro.maxOutput, 10000);
  assert.equal(PLANS.premium.maxOutput, 10000);
  assert.equal(PLANS.gratuit.search, false);
  assert.equal(PLANS.standard.search, false);
  assert.equal(PLANS.pro.search, true);
  assert.equal(PLANS.premium.search, true);
  assert.equal(PLANS.gratuit.trialDays, 14);
  assert.equal(Object.keys(MODEL_RATE).length, 22);
  assert.equal(PLANS.gratuit.models.length, 5);
  assert.equal(PLANS.standard.models.length, 10);
  assert.equal(PLANS.pro.models.length, 20);
  assert.equal(PLANS.premium.models.length, 22);
  assert.equal(MODEL_RATE['claude-haiku-5-5'].rate, 1);
  assert.equal(MODEL_RATE['gpt-6-luna'].rate, 1);
  assert.equal(MODEL_RATE['qwen3.8-flash'].rate, 1);
  assert.equal(MODEL_RATE['deepseek-v4-pro'].rate, 9);
  assert.equal(MODEL_RATE['gpt-6-3-astra'].rate, 80);
  assert.equal(MODEL_RATE['gpt-oss-120b'].rate, 0);
  assert.equal(MODEL_RATE['gpt-oss-120b'].provider, 'groq');
  assert.ok(PLANS.gratuit.models.includes('gpt-oss-120b'));
  assert.ok(PLANS.pro.models.includes('gpt-oss-120b'));
  assert.deepEqual([...PLANS.gratuit.models], ['claude-haiku-5-5', 'gpt-6-luna', 'llama-4-scout', 'mistral-small-4', 'gpt-oss-120b']);
});

test('reserve consomme les crédits et remaining les retourne', () => {
  const userId = nextUserId();
  const reservation = reserveGratuit(userId, 100, NOW);
  assert.equal(reservation.reserved, 1100);
  assert.deepEqual(remaining(userId, 'gratuit', NOW), {
    window: 18900,
    week: 98900,
    windowResetsAt: new Date(NOW + WINDOW_MS).toISOString(),
    trialEndsAt: new Date(NOW + 14 * DAY_MS).toISOString(),
    trialExpired: false,
  });
});

test('GPT OSS 120B ne consomme aucun crédit en formule Gratuit', () => {
  const userId = nextUserId();
  const reservation = reserve({
    userId,
    plan: 'gratuit',
    model: 'gpt-oss-120b',
    inputTokens: 1000,
    now: NOW,
  });
  assert.equal(reservation.reserved, 0);
  assert.equal(reservation.rate, 0);
  assert.equal(remaining(userId, 'gratuit', NOW).window, 20000);
});

test('les modèles sont verrouillés selon la formule', () => {
  const userId = nextUserId();
  assert.throws(
    () => reserve({ userId, plan: 'gratuit', model: 'grok-4-3', inputTokens: 0, now: NOW }),
    /Modèle non inclus/,
  );
  assert.throws(
    () => reserve({ userId, plan: 'standard', model: 'claude-sonnet-5-5', inputTokens: 0, now: NOW }),
    /Modèle non inclus/,
  );
  const premiumReservation = reserve({
    userId,
    plan: 'premium',
    model: 'gpt-6-3-astra',
    inputTokens: 0,
    now: NOW,
  });
  assert.equal(premiumReservation.reserved, 800000);
});

test('la recherche web est réservée aux modèles et formules autorisés', () => {
  const standardUser = nextUserId();
  assert.throws(
    () => reserve({ userId: standardUser, plan: 'standard', model: 'grok-4-3', inputTokens: 0, useSearch: true, now: NOW }),
    /Recherche web indisponible/,
  );
  const proUser = nextUserId();
  assert.throws(
    () => reserve({ userId: proUser, plan: 'pro', model: 'claude-sonnet-5-5', inputTokens: 0, useSearch: true, now: NOW }),
    /Recherche web indisponible/,
  );
  const allowedUser = nextUserId();
  const reservation = reserve({
    userId: allowedUser,
    plan: 'pro',
    model: 'grok-4-3',
    inputTokens: 0,
    useSearch: true,
    now: NOW,
  });
  assert.equal(reservation.reserved, 10000 * 6 + SEARCH_CREDITS);
});

test('l’historique est limité à 90 000 tokens', () => {
  const userId = nextUserId();
  assert.throws(
    () => reserveGratuit(userId, MAX_INPUT_TOKENS + 1, NOW),
    /Historique trop long/,
  );
});

test('le quota de fenêtre est bloqué avec la date de renouvellement', () => {
  const userId = nextUserId();
  reserveGratuit(userId, 19000, NOW);
  assert.throws(
    () => reserveGratuit(userId, 0, NOW),
    (error) => error.code === 'WINDOW_QUOTA_EXCEEDED' && error.resetAt === new Date(NOW + WINDOW_MS).toISOString(),
  );
  assert.equal(remaining(userId, 'gratuit', NOW).window, 0);
});

test('la fenêtre se renouvelle après 2,5 heures', () => {
  const userId = nextUserId();
  reserveGratuit(userId, 19000, NOW);
  const nextWindow = NOW + WINDOW_MS;
  const reservation = reserveGratuit(userId, 0, nextWindow);
  assert.equal(reservation.windowStart, nextWindow);
  assert.equal(remaining(userId, 'gratuit', nextWindow).window, 19000);
});

test('le plafond hebdomadaire est appliqué', () => {
  const userId = nextUserId();
  for (let index = 0; index < 5; index += 1) {
    reserveGratuit(userId, 19000, NOW + index * WINDOW_MS);
  }
  assert.throws(
    () => reserveGratuit(userId, 0, NOW + 4 * WINDOW_MS),
    /Plafond hebdomadaire atteint/,
  );
  assert.equal(remaining(userId, 'gratuit', NOW + 4 * WINDOW_MS).week, 0);
});

test('settle rembourse la différence entre réservé et consommé', () => {
  const userId = nextUserId();
  const reservation = reserve({
    userId,
    plan: 'standard',
    model: 'claude-haiku-5-5',
    inputTokens: 1000,
    now: NOW,
  });
  assert.equal(reservation.reserved, 3000);
  const actual = settle(reservation, { inputTokens: 800, outputTokens: 400, now: NOW });
  assert.equal(actual, 1200);
  assert.deepEqual(remaining(userId, 'standard', NOW), {
    window: 98800,
    week: 998800,
    windowResetsAt: new Date(NOW + WINDOW_MS).toISOString(),
    trialEndsAt: null,
    trialExpired: false,
  });
});

test('une erreur fournisseur rembourse toute la réservation', () => {
  const userId = nextUserId();
  const reservation = reserveGratuit(userId, 100, NOW);
  const actual = settle(reservation, { now: NOW });
  assert.equal(actual, 0);
  assert.deepEqual(remaining(userId, 'gratuit', NOW), {
    window: 20000,
    week: 100000,
    windowResetsAt: new Date(NOW + WINDOW_MS).toISOString(),
    trialEndsAt: new Date(NOW + 14 * DAY_MS).toISOString(),
    trialExpired: false,
  });
});

test('les valeurs négatives sont refusées', () => {
  const userId = nextUserId();
  assert.throws(() => reserveGratuit(userId, -1, NOW), /inputTokens invalide/);
  const reservation = reserveGratuit(userId, 0, NOW);
  assert.throws(() => settle(reservation, { outputTokens: -1, now: NOW }), /outputTokens invalide/);
});

test('la semaine se renouvelle après 7 jours', () => {
  const userId = nextUserId();
  reserveGratuit(userId, 19000, NOW);
  const nextWeek = NOW + WEEK_MS;
  const reservation = reserveGratuit(userId, 0, nextWeek);
  assert.equal(reservation.weekStart, nextWeek);
  assert.equal(remaining(userId, 'gratuit', nextWeek).week, 99000);
});

test('l’essai gratuit expire après 14 jours', () => {
  const userId = nextUserId();
  const trialEndsAt = new Date(NOW + 14 * DAY_MS).toISOString();
  reserveGratuit(userId, 0, NOW);
  assert.equal(remaining(userId, 'gratuit', NOW).trialEndsAt, trialEndsAt);
  assert.equal(remaining(userId, 'gratuit', NOW).trialExpired, false);
  assert.throws(
    () => reserveGratuit(userId, 0, NOW + 14 * DAY_MS),
    (error) => error.code === 'TRIAL_EXPIRED' && error.trialEndsAt === trialEndsAt,
  );
  assert.equal(remaining(userId, 'gratuit', NOW + 14 * DAY_MS).trialExpired, true);
});

test('la date d’essai est conservée dès la première lecture des crédits', () => {
  const userId = nextUserId();
  const trialEndsAt = new Date(NOW + 14 * DAY_MS).toISOString();
  assert.equal(remaining(userId, 'gratuit', NOW).trialEndsAt, trialEndsAt);
  reserveGratuit(userId, 0, NOW + 1000);
  assert.equal(remaining(userId, 'gratuit', NOW + 1000).trialEndsAt, trialEndsAt);
});
