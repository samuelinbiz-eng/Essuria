const test = require('node:test');

const assert = require('node:assert/strict');

const { createFirestoreCreditCounter } = require('./firestoreCreditCounter');
const { WINDOW_MS, DAY_MS } = require('./creditRules');

const NOW = 1700000000000;

function createFakeFirestore() {
  const documents = new Map();

  function createDocumentReference(id) {
    return {
      id,
      async get() {
        return {
          exists: documents.has(id),
          data: () => documents.get(id),
        };
      },
    };
  }

  const db = {
    collection() {
      return { doc: createDocumentReference };
    },
    async runTransaction(callback) {
      const transaction = {
        get(reference) {
          return reference.get();
        },
        set(reference, data) {
          documents.set(reference.id, data);
        },
      };
      return callback(transaction);
    },
  };

  return { db, documents };
}

test('reserve et remaining persistent les crédits dans Firestore', async () => {
  const { db } = createFakeFirestore();
  const counter = createFirestoreCreditCounter({ db });
  const reservation = await counter.reserve({
    userId: 'firebase-user-1',
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    inputTokens: 100,
    now: NOW,
  });
  assert.equal(reservation.reserved, 1100);
  const expected = {
    window: 18900,
    week: 98900,
    windowResetsAt: new Date(NOW + WINDOW_MS).toISOString(),
    trialEndsAt: new Date(NOW + 14 * DAY_MS).toISOString(),
    trialExpired: false,
  };
  assert.deepEqual(await counter.remaining('firebase-user-1', 'gratuit', NOW), expected);
  const secondCounter = createFirestoreCreditCounter({ db });
  assert.deepEqual(await secondCounter.remaining('firebase-user-1', 'gratuit', NOW), expected);
});

test('settle rembourse la différence dans Firestore', async () => {
  const { db } = createFakeFirestore();
  const counter = createFirestoreCreditCounter({ db });
  const reservation = await counter.reserve({
    userId: 'firebase-user-2',
    plan: 'standard',
    model: 'claude-haiku-5-5',
    inputTokens: 1000,
    now: NOW,
  });
  const actual = await counter.settle(reservation, { inputTokens: 800, outputTokens: 400, now: NOW });
  assert.equal(actual, 1200);
  assert.deepEqual(await counter.remaining('firebase-user-2', 'standard', NOW), {
    window: 98800,
    week: 998800,
    windowResetsAt: new Date(NOW + WINDOW_MS).toISOString(),
    trialEndsAt: null,
    trialExpired: false,
  });
});

test('Firestore applique le quota de fenêtre', async () => {
  const { db } = createFakeFirestore();
  const counter = createFirestoreCreditCounter({ db });
  await counter.reserve({
    userId: 'firebase-user-3',
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    inputTokens: 19000,
    now: NOW,
  });
  await assert.rejects(
    counter.reserve({
      userId: 'firebase-user-3',
      plan: 'gratuit',
      model: 'claude-haiku-5-5',
      inputTokens: 0,
      now: NOW,
    }),
    (error) => error.code === 'WINDOW_QUOTA_EXCEEDED',
  );
  assert.equal((await counter.remaining('firebase-user-3', 'gratuit', NOW)).window, 0);
});

test('checkReservation valide sans persister les crédits', async () => {
  const { db, documents } = createFakeFirestore();
  const counter = createFirestoreCreditCounter({ db });
  const result = await counter.checkReservation({
    userId: 'firebase-user-4',
    plan: 'gratuit',
    model: 'claude-haiku-5-5',
    inputTokens: 100,
    now: NOW,
  });
  assert.equal(result.reservation.reserved, 1100);
  assert.equal(result.remaining.window, 18900);
  assert.equal(documents.has('firebase-user-4'), false);
  assert.equal((await counter.remaining('firebase-user-4', 'gratuit', NOW)).window, 20000);
});
