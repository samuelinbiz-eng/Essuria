const {
  assertUserId,
  assertNow,
  createUsage,
  buildReservation,
  buildSettlement,
  getRemaining,
} = require('./creditRules');

function createFirestoreCreditCounter({ db, collection = 'usage' }) {
  if (!db || typeof db.collection !== 'function' || typeof db.runTransaction !== 'function') {
    throw new Error('Firestore invalide');
  }
  const usageCollection = db.collection(collection);

  function getDocument(userId) {
    return usageCollection.doc(userId);
  }

  async function readInTransaction(transaction, userId) {
    const snapshot = await transaction.get(getDocument(userId));
    return snapshot.exists ? snapshot.data() : undefined;
  }

  async function reserve(args) {
    assertUserId(args.userId);
    const now = args.now ?? Date.now();
    assertNow(now);
    return db.runTransaction(async (transaction) => {
      const userUsage = await readInTransaction(transaction, args.userId);
      const { reservation, usage } = buildReservation({ ...args, now, userUsage });
      transaction.set(getDocument(args.userId), usage);
      return reservation;
    });
  }

  async function settle(reservation, details = {}) {
    const userId = reservation?.userId;
    assertUserId(userId);
    const now = details.now ?? Date.now();
    assertNow(now);
    return db.runTransaction(async (transaction) => {
      const userUsage = await readInTransaction(transaction, userId);
      const { actual, usage } = buildSettlement({ ...details, now, reservation, userUsage });
      transaction.set(getDocument(userId), usage);
      return actual;
    });
  }

  async function remaining(userId, plan, now = Date.now()) {
    assertUserId(userId);
    assertNow(now);
    return db.runTransaction(async (transaction) => {
      const reference = getDocument(userId);
      const snapshot = await transaction.get(reference);
      if (snapshot.exists) {
        return getRemaining({ userId, plan, now, userUsage: snapshot.data() });
      }
      const userUsage = createUsage(now);
      transaction.set(reference, userUsage);
      return getRemaining({ userId, plan, now, userUsage });
    });
  }

  async function checkReservation(args) {
    assertUserId(args.userId);
    const now = args.now ?? Date.now();
    assertNow(now);
    const snapshot = await getDocument(args.userId).get();
    const userUsage = snapshot.exists ? snapshot.data() : undefined;
    const { reservation, usage } = buildReservation({ ...args, now, userUsage });
    return {
      reservation,
      remaining: getRemaining({ userId: args.userId, plan: args.plan, now, userUsage: usage }),
    };
  }

  return { reserve, settle, remaining, checkReservation };
}

module.exports = { createFirestoreCreditCounter };
