import mongoose from 'mongoose';
import { Session, Swap, User } from '../models/index.js';
import { cancelFutureClasses } from '../services/classes.js';
import { CLASS_COST } from '../services/credits.js';
import { AppError } from '../utils/AppError.js';
import { CLASS_LENGTH, upcomingStarts } from '../utils/time.js';

const has = (ids, id) => ids.some((item) => String(item) === String(id));

const SWAP_DETAILS = [
  { path: 'members', select: 'name city isDeleted' },
  { path: 'links.skill', select: 'name' },
];

// The third person in a circle can see that a class is booked, but never its
// Meet link. Links are only sent by the sessions API, to teacher and student.
function present(swap, sessions) {
  return {
    id: String(swap._id),
    type: swap.type,
    status: swap.status,
    requestedBy: String(swap.acceptedBy[0]), // the sender always accepts first
    acceptedBy: swap.acceptedBy.map(String),
    createdAt: swap.createdAt,
    members: swap.members.map((user) => ({ id: String(user._id), name: user.name, city: user.city, isDeleted: Boolean(user.isDeleted) })),
    links: swap.links.map((link) => {
      const session = sessions.find((s) => String(s.swap) === String(swap._id) && String(s.teacher) === String(link.teacher));
      return {
        teacher: String(link.teacher),
        student: String(link.student),
        skill: link.skill?.name ?? 'Removed skill',
        session: session ? { status: session.status, startTime: session.startTime } : null,
      };
    }),
  };
}

export async function listSwaps(req, res) {
  const swaps = await Swap.find({ members: req.user._id }).sort({ createdAt: -1 }).limit(100).populate(SWAP_DETAILS).lean();
  const sessions = await Session.find({ swap: { $in: swaps.map((swap) => swap._id) }, status: { $ne: 'cancelled' } })
    .select('swap teacher status startTime')
    .lean();
  res.json({ swaps: swaps.map((swap) => present(swap, sessions)) });
}

async function saveRequest(res, swap) {
  try {
    const saved = await Swap.create(swap);
    res.status(201).json({ id: saved.id });
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'This swap is already open. See it in My swaps.');
    throw err;
  }
}

export async function requestSwap(req, res) {
  const me = req.user;
  const { members: otherIds, skills } = req.body;
  const others = await User.find({ _id: { $in: otherIds }, isBlocked: false, emailVerified: { $ne: false } }).select('teaches wants');
  const members = [me, ...otherIds.map((id) => others.find((user) => user.id === id))];

  const links = members.map((teacher, i) => ({ teacher, student: members[(i + 1) % members.length], skill: skills[i] }));
  // Never trust the browser: check that every link is still a real match.
  const isReal =
    new Set(members.map((user) => user?.id)).size === members.length &&
    links.every(({ teacher, student, skill }) => teacher && student && has(teacher.teaches, skill) && has(student.wants, skill));
  if (!isReal) throw new AppError(409, 'This match has changed. Reload your matches and try again.');

  await saveRequest(res, {
    type: members.length === 2 ? 'direct' : 'circle',
    members: members.map((user) => user._id),
    links: links.map(({ teacher, student, skill }) => ({ teacher: teacher._id, student: student._id, skill })),
    acceptedBy: [me._id],
  });
}

export async function requestCreditClass(req, res) {
  const me = req.user;
  const { teacher: teacherId, skill } = req.body;
  if (teacherId === me.id) throw new AppError(400, 'You cannot request a class from yourself');
  if (me.credits < CLASS_COST) throw new AppError(400, 'You need 1 free credit. Teach a class to earn one.');

  const teacher = await User.findOne({ _id: teacherId, teaches: skill, isBlocked: false, emailVerified: { $ne: false } }).select('_id');
  if (!teacher) throw new AppError(409, 'This teacher no longer offers this skill');

  await saveRequest(res, {
    type: 'credit',
    members: [me._id, teacher._id],
    links: [{ teacher: teacher._id, student: me._id, skill }],
    acceptedBy: [me._id],
  });
}

// Finds a swap I belong to, for a clear error after an update matched nothing.
async function explain(req, message) {
  const swap = await Swap.exists({ _id: req.params.id, members: req.user._id });
  throw swap ? new AppError(409, message) : new AppError(404, 'Swap not found');
}

export async function acceptSwap(req, res) {
  const me = req.user._id;
  const swap = await Swap.findOne({ _id: req.params.id, members: me }).select('members');
  if (!swap) throw new AppError(404, 'Swap not found');
  if (await User.exists({ _id: { $in: swap.members }, isBlocked: true })) {
    throw new AppError(409, 'A member of this swap is no longer available');
  }

  // One atomic step: add me, and switch to active if I was the last one. Two
  // people accepting together, or one rejecting, cannot leave it half done.
  const updated = await Swap.findOneAndUpdate(
    { _id: req.params.id, status: 'pending', members: me, acceptedBy: { $ne: me } },
    [
      { $set: { acceptedBy: { $concatArrays: ['$acceptedBy', [me]] }, updatedAt: '$$NOW' } },
      { $set: { status: { $cond: [{ $eq: [{ $size: '$acceptedBy' }, { $size: '$members' }] }, 'active', 'pending'] } } },
    ],
    { returnDocument: 'after', updatePipeline: true },
  );
  if (!updated) await explain(req, 'This request is no longer waiting for your answer');
  res.json({ status: updated.status });
}

export async function rejectSwap(req, res) {
  const me = req.user._id;
  const updated = await Swap.findOneAndUpdate(
    { _id: req.params.id, status: 'pending', members: me, acceptedBy: { $ne: me } },
    { $set: { status: 'rejected' } },
  );
  if (!updated) await explain(req, 'This request is no longer waiting for your answer');
  res.json({ status: 'rejected' });
}

// The sender can withdraw a pending request. Any member can end an active swap.
export async function cancelSwap(req, res) {
  const me = req.user._id;
  await mongoose.connection.transaction(async (dbSession) => {
    const swap = await Swap.findOneAndUpdate(
      { _id: req.params.id, members: me, $or: [{ status: 'active' }, { status: 'pending', 'acceptedBy.0': me }] },
      { $set: { status: 'cancelled' } },
      { session: dbSession },
    );
    if (!swap) await explain(req, 'This swap can no longer be cancelled');

    const open = await Session.find({ swap: swap._id, status: { $in: ['booked', 'disputed'] } }).session(dbSession);
    // Otherwise a student could take a class and cancel to get the credit back.
    if (open.some((session) => session.status === 'disputed' || session.startTime <= new Date())) {
      throw new AppError(409, 'A class in this swap has already started. Finish it before ending the swap.');
    }
    await cancelFutureClasses([swap._id], dbSession);
  });
  res.json({ status: 'cancelled' });
}

// Times I can book with my teacher in this swap.
export async function listSlots(req, res) {
  const me = req.user;
  const swap = await Swap.findOne({ _id: req.params.id, status: 'active', 'links.student': me._id });
  if (!swap) throw new AppError(404, 'There is no class to book here');
  const link = swap.links.find((item) => item.student.equals(me._id));
  const teacher = await User.findById(link.teacher).select('availability');

  const starts = upcomingStarts(teacher.availability);
  const people = [me._id, teacher._id];
  const busy = await Session.find({
    status: 'booked',
    startTime: { $gt: new Date(Date.now() - CLASS_LENGTH) },
    $or: [{ teacher: { $in: people } }, { student: { $in: people } }],
  })
    .select('startTime')
    .lean();

  const mine = new Set(upcomingStarts(me.availability).map(Number));
  res.json({
    slots: starts
      .filter((start) => !busy.some((session) => Math.abs(session.startTime - start) < CLASS_LENGTH))
      .map((start) => ({ start, bothFree: mine.has(Number(start)) })),
  });
}
