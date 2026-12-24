import { Session, Swap } from '../models/index.js';
import { releaseCredit, transferCredit } from './credits.js';

// Shared endings for a class. The caller has already changed the class status
// in the same transaction, which is what makes each of these happen only once.

export async function payTeacher(session, dbSession) {
  await transferCredit(session, dbSession);

  // Lock the swap, so two last classes finishing together both count.
  const swap = await Swap.findOneAndUpdate({ _id: session.swap }, { $inc: { __v: 1 } }, { session: dbSession });
  const done = await Session.countDocuments({ swap: swap._id, status: 'completed' }).session(dbSession);
  if (swap.status === 'active' && done === swap.links.length) {
    await Swap.updateOne({ _id: swap._id }, { $set: { status: 'completed' } }, { session: dbSession });
  }
}

// Cancels classes that have not started and gives the held credits back.
export async function cancelFutureClasses(swapIds, dbSession) {
  const sessions = await Session.find({ swap: { $in: swapIds }, status: 'booked', startTime: { $gt: new Date() } }).session(dbSession);
  for (const session of sessions) {
    await Session.updateOne({ _id: session._id }, { $set: { status: 'cancelled' } }, { session: dbSession });
    await releaseCredit(session.student, dbSession);
  }
}
