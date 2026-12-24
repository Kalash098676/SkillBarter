import { Transaction, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

// Every class costs one credit, because every class is one hour.
export const CLASS_COST = 1;

// These functions must run inside a MongoDB transaction: `dbSession` is
// required, so a class and its credit always change together or not at all.
// Each filter checks the balance in the same step as the change, so a balance
// can never go below zero.

async function move(dbSession, filter, change, message) {
  if (!dbSession?.inTransaction()) throw new Error('Credits can only move inside a transaction');
  const { modifiedCount } = await User.updateOne(filter, { $inc: change }, { session: dbSession });
  if (modifiedCount !== 1) throw new AppError(400, message);
}

export const holdCredit = (studentId, dbSession) =>
  move(
    dbSession,
    { _id: studentId, credits: { $gte: CLASS_COST } },
    { credits: -CLASS_COST, heldCredits: CLASS_COST },
    'You need 1 free credit to book. Teach a class to earn one.',
  );

export const releaseCredit = (studentId, dbSession) =>
  move(
    dbSession,
    { _id: studentId, heldCredits: { $gte: CLASS_COST } },
    { credits: CLASS_COST, heldCredits: -CLASS_COST },
    'The held credit was not found',
  );

export async function transferCredit(classSession, dbSession) {
  const { _id, student, teacher } = classSession;
  // The unique index on `session` makes a second transfer fail here, and that
  // rolls back everything else in the transaction.
  await Transaction.create([{ session: _id, from: student, to: teacher, amount: CLASS_COST }], { session: dbSession });
  await move(dbSession, { _id: student, heldCredits: { $gte: CLASS_COST } }, { heldCredits: -CLASS_COST }, 'The held credit was not found');
  await move(dbSession, { _id: teacher }, { credits: CLASS_COST }, 'The teacher was not found');
}
