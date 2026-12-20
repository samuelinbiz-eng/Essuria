const {
  WINDOW_MS,
  WEEK_MS,
  DAY_MS,
  SEARCH_CREDITS,
  MAX_INPUT_TOKENS,
  MODEL_RATE,
  PLANS,
  createUsage,
  buildReservation,
  buildSettlement,
  getRemaining,
} = require('./creditRules');

const usage = new Map();

function reserve(args) {
  const { reservation, usage: nextUsage } = buildReservation({
    ...args,
    userUsage: usage.get(args.userId),
  });
  usage.set(args.userId, nextUsage);
  return reservation;
}

function settle(reservation, details = {}) {
  const userId = reservation?.userId;
  const { actual, usage: nextUsage } = buildSettlement({
    ...details,
    reservation,
    userUsage: usage.get(userId),
  });
  usage.set(userId, nextUsage);
  return actual;
}

function remaining(userId, plan, now = Date.now()) {
  if (!usage.has(userId)) usage.set(userId, createUsage(now));
  return getRemaining({ userId, plan, now, userUsage: usage.get(userId) });
}

module.exports = {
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
};
