// F5: Send money (uses F6 fee + daily limit). MongoDB + Mongoose.
const mongoose = require('mongoose');
const User = require('../models/User');
const Transaction = require('../models/Transaction');
const {
  DAILY_SEND_LIMIT, round2, calculateTotal, getTodaySent, exceedsDailyLimit,
} = require('./feeAndLimit');

class SendError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * verifyPin : F2 function (Member 1). Contract:
 *   async verifyPin(user, pin) -> { ok: true }
 *      or { ok: false, code: 'PIN_NOT_SET' | 'PIN_LOCKED' | 'WRONG_PIN', message }
 *   Wrong counter / 30s lock / reset on success live inside verifyPin.
 */
function createSendMoney({ verifyPin }) {
  return async function sendMoney(sender, { to_email, amount, pin, note }) {
    // 1. amount: positive, max 2 decimals
    if (!/^\d+(\.\d{1,2})?$/.test(String(amount)) || Number(amount) <= 0) {
      throw new SendError(400, 'INVALID_AMOUNT', 'Amount must be a positive number with max 2 decimals');
    }
    const amt = round2(Number(amount));

    if (!to_email || typeof to_email !== 'string') {
      throw new SendError(400, 'INVALID_EMAIL', 'Receiver email is required');
    }
    if (pin === undefined || pin === null || pin === '') {
      throw new SendError(400, 'PIN_REQUIRED', 'PIN is required');
    }

    // 2. PIN (set? locked? correct?) - F2
    const pinResult = await verifyPin(sender, String(pin));
    if (!pinResult.ok) {
      const status = pinResult.code === 'PIN_LOCKED' ? 429 : pinResult.code === 'PIN_NOT_SET' ? 400 : 401;
      throw new SendError(status, pinResult.code, pinResult.message || 'PIN error');
    }

    // 3. receiver
    const receiver = await User.findOne({ email: to_email.trim().toLowerCase() }).select('_id email');
    if (!receiver) throw new SendError(404, 'UNKNOWN_USER', 'Receiver not found');
    if (receiver._id.equals(sender._id)) {
      throw new SendError(400, 'SELF_SEND', 'You cannot send money to yourself');
    }

    // 4. fee + early daily-limit check (F6)
    const { fee, total } = calculateTotal(amt);
    if (exceedsDailyLimit(await getTodaySent(Transaction, sender._id), amt)) {
      throw new SendError(400, 'DAILY_LIMIT', `Daily send limit of ${DAILY_SEND_LIMIT} BDT exceeded`);
    }

    // 5. atomic transfer: either everything commits, or nothing changes
    const session = await mongoose.startSession();
    let txDoc;
    try {
      await session.withTransaction(async () => {
        // a) debit sender only if balance >= total (atomic check + update).
        //    This write also makes parallel sends of the same sender conflict,
        //    so the daily-limit check below can't be raced.
        const debited = await User.findOneAndUpdate(
          { _id: sender._id, balance: { $gte: total } },
          { $inc: { balance: -total } },
          { session, new: true }
        );
        if (!debited) throw new SendError(400, 'INSUFFICIENT_BALANCE', 'Insufficient balance');

        // b) re-check daily limit inside the transaction
        if (exceedsDailyLimit(await getTodaySent(Transaction, sender._id, session), amt)) {
          throw new SendError(400, 'DAILY_LIMIT', `Daily send limit of ${DAILY_SEND_LIMIT} BDT exceeded`);
        }

        // c) credit receiver
        const credited = await User.updateOne(
          { _id: receiver._id }, { $inc: { balance: amt } }, { session }
        );
        if (credited.modifiedCount !== 1) throw new SendError(500, 'CREDIT_FAILED', 'Transfer failed');

        // d) transaction record
        [txDoc] = await Transaction.create(
          [{ type: 'SENT', from_user: sender._id, to_user: receiver._id,
             amount: amt, fee, note: note || null }],
          { session }
        );
      });
    } finally {
      await session.endSession();
    }

    return { transaction_id: txDoc._id, to: receiver.email, amount: amt, fee, total_deducted: total };
  };
}

module.exports = { createSendMoney, SendError };
