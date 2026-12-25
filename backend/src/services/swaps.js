import cron from 'node-cron';
import { Swap, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { upcomingStarts } from '../utils/time.js';
import { NOTICE, createClass } from './classes.js';
import { CLASS_COST } from './credits.js';
import { notifyActive } from './notify.js';
import { createVideoLink } from './videoLinks.js';

// Books every class of an active swap at the first hour that fits both people.
// A class without such an hour, or without a free credit, is left for the
// student to book. So this never fails, and never undoes the swap.
async function bookClasses(swap) {
  const people = await User.find({ _id: { $in: swap.members } }).select('availability credits');
  const find = (id) => people.find((person) => person._id.equals(id));

  // One after another, so two classes of one person never get the same hour.
  for (const { teacher, student } of swap.links) {
    try {
      // A quick look first, so no video room is made for nothing. createClass
      // checks everything again, safely.
      const studentTimes = new Set(upcomingStarts(find(student).availability).map(Number));
      const canFit = upcomingStarts(find(teacher).availability).some((start) => start - Date.now() >= NOTICE && studentTimes.has(Number(start)));
      if (!canFit || find(student).credits < CLASS_COST) continue;
      await createClass({ swapId: swap._id, studentId: student, meetLink: await createVideoLink() });
    } catch (err) {
      if (!(err instanceof AppError)) console.error(`Automatic booking failed: ${err.message}`);
    }
  }
}

// Returns the changed swap, or null if this person has nothing to accept.
export async function acceptAs(swapId, userId) {
  // One atomic step: add the person, and switch to active if they were the last
  // one. Two people accepting together, or one rejecting, cannot leave it half
  // done, and only one of them sees "active" here.
  const swap = await Swap.findOneAndUpdate(
    { _id: swapId, status: 'pending', members: userId, acceptedBy: { $ne: userId } },
    [
      { $set: { acceptedBy: { $concatArrays: ['$acceptedBy', [userId]] }, updatedAt: '$$NOW' } },
      { $set: { status: { $cond: [{ $eq: [{ $size: '$acceptedBy' }, { $size: '$members' }] }, 'active', 'pending'] } } },
    ],
    { returnDocument: 'after', updatePipeline: true },
  );
  if (swap?.status === 'active') {
    await bookClasses(swap);
    notifyActive(swap._id);
  }
  return swap;
}

// Demo members have nobody behind them, so they accept by themselves. Real
// members are never touched: only ids with isDemo are used. Returns the status.
export async function acceptForDemos(swap) {
  const people = await User.find({ _id: { $in: swap.members } }).select('isDemo isBlocked');
  let { status } = swap;
  if (people.some((person) => person.isBlocked)) return status;
  for (const { _id, isDemo } of people) {
    if (!isDemo || swap.acceptedBy.some((id) => id.equals(_id))) continue;
    status = (await acceptAs(swap._id, _id))?.status ?? status;
  }
  return status;
}

export async function acceptWaitingDemos() {
  const demos = await User.distinct('_id', { isDemo: true });
  if (demos.length === 0) return;
  for (const swap of await Swap.find({ status: 'pending', members: { $in: demos } })) await acceptForDemos(swap);
}

// Demo members from before isDemo existed. New accounts always have the field,
// so nobody can become a demo member by choosing such a name or address.
export const markOldDemos = () =>
  User.updateMany(
    { isDemo: { $exists: false }, email: /^[^@+]+\+dummy-[a-z]+@/, name: / \(Demo\)$/, role: { $ne: 'admin' } },
    { $set: { isDemo: true } },
  );

// Also answers requests that were waiting before a restart or an update.
export function startDemoMembers() {
  const run = () => acceptWaitingDemos().catch((err) => console.error('Demo members failed:', err));
  markOldDemos().then(run).catch((err) => console.error('Demo members failed:', err));
  return cron.schedule('* * * * *', run, { noOverlap: true });
}
