// F6: Daily limit and fee
const DAILY_SEND_LIMIT = 5000; // BDT per day
const FEE_RATE = 0.01;         // 1%
const MIN_FEE = 2;             // BDT
const TZ_OFFSET_HOURS = 6;     // Dhaka (UTC+6). Set 0 for UTC.

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// fee = max(1% of amount, 2 BDT), charged to the sender
function calculateFee(amount) {
  return round2(Math.max(amount * FEE_RATE, MIN_FEE));
}

// total deducted from sender = amount + fee
function calculateTotal(amount) {
  const fee = calculateFee(amount);
  return { fee, total: round2(amount + fee) };
}

// Start of "today" (00:00 Dhaka time) as a UTC Date
function startOfToday(now = new Date()) {
  const shifted = new Date(now.getTime() + TZ_OFFSET_HOURS * 3600 * 1000);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - TZ_OFFSET_HOURS * 3600 * 1000);
}

// Sum of today's SENT amounts only (Added / Received / earlier days not counted).
// Fee is NOT counted in the limit, only `amount` (written in README).
async function getTodaySent(Transaction, userId, session) {
  const rows = await Transaction.aggregate([
    { $match: { type: 'SENT', from_user: userId, created_at: { $gte: startOfToday() } } },
    { $group: { _id: null, sent: { $sum: '$amount' } } },
  ]).session(session || null);
  return round2(rows.length ? rows[0].sent : 0);
}

function exceedsDailyLimit(todaySent, amount) {
  return round2(todaySent + amount) > DAILY_SEND_LIMIT;
}

module.exports = {
  DAILY_SEND_LIMIT, FEE_RATE, MIN_FEE,
  round2, calculateFee, calculateTotal, startOfToday, getTodaySent, exceedsDailyLimit,
};
