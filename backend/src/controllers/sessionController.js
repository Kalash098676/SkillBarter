import mongoose from 'mongoose';
import { Report, Review, Session, Swap, User } from '../models/index.js';
import { payTeacher } from '../services/classes.js';
import { holdCredit, releaseCredit } from '../services/credits.js';
import { AppError } from '../utils/AppError.js';
import { CLASS_LENGTH, upcomingStarts } from '../utils/time.js';

const involves = (userId) => ({ $or: [{ teacher: userId }, { student: userId }] });

export async function listSessions(req, res) {
  const me = req.user._id;
  const sessions = await Session.find(involves(me))
    .sort({ startTime: -1 })
    .limit(200)
    .populate([
      { path: 'teacher', select: 'name isDeleted' },
      { path: 'student', select: 'name isDeleted' },
      { path: 'skill', select: 'name' },
    ]);
  const reviews = await Review.find({ session: { $in: sessions.map((session) => session._id) } }).select('session rating comment').lean();
  const reviewOf = new Map(reviews.map(({ session, rating, comment }) => [String(session), { rating, comment }]));

  res.json({
    sessions: sessions.map((session) => {
      const isTeacher = session.teacher._id.equals(me);
      const other = isTeacher ? session.student : session.teacher;
      return {
        id: session.id,
        role: isTeacher ? 'teacher' : 'student',
        with: { id: other.id, name: other.name, isDeleted: Boolean(other.isDeleted) },
        skill: session.skill?.name ?? 'Removed skill',
        startTime: session.startTime,
        endTime: session.endTime,
        meetLink: session.meetLink,
        status: session.status,
        review: reviewOf.get(session.id) ?? null,
      };
    }),
  });
}

// Only the student books, because it is the student's credit that is held.
export async function bookSession(req, res) {
  const me = req.user._id;
  const { swap: swapId, startTime, meetLink } = req.body;

  const created = await mongoose.connection.transaction(async (dbSession) => {
    // Changing __v locks the document for this transaction. Two bookings that
    // share a swap or a person then conflict, and MongoDB re-runs one of them,
    // which sees the other's result. Reading alone would not protect us.
    const lock = { $inc: { __v: 1 } };
    const options = { session: dbSession, returnDocument: 'after' };

    const swap = await Swap.findOneAndUpdate({ _id: swapId, status: 'active', 'links.student': me }, lock, options);
    if (!swap) throw new AppError(404, 'There is no class to book here');
    const link = swap.links.find((item) => item.student.equals(me));

    const teacher = await User.findOneAndUpdate({ _id: link.teacher, isBlocked: false }, lock, options);
    if (!teacher) throw new AppError(409, 'This teacher is no longer available');

    const existing = await Session.exists({ swap: swap._id, teacher: teacher._id, status: { $ne: 'cancelled' } }).session(dbSession);
    if (existing) throw new AppError(409, 'This class is already booked');

    if (!upcomingStarts(teacher.availability).some((start) => Number(start) === Number(startTime))) {
      throw new AppError(400, 'Choose a time when the teacher is free', { startTime: 'Choose a time from the list' });
    }

    await holdCredit(me, dbSession); // also locks the student

    // Either person could be teaching or learning somewhere else at this time.
    const people = [me, teacher._id];
    const clash = await Session.exists({
      status: 'booked',
      startTime: { $gt: new Date(Number(startTime) - CLASS_LENGTH), $lt: new Date(Number(startTime) + CLASS_LENGTH) },
      $or: [{ teacher: { $in: people } }, { student: { $in: people } }],
    }).session(dbSession);
    if (clash) throw new AppError(409, 'One of you already has a class at this time', { startTime: 'Choose another time' });

    const [session] = await Session.create(
      [{ swap: swap._id, teacher: teacher._id, student: me, skill: link.skill, startTime, meetLink }],
      { session: dbSession },
    );
    return session;
  });

  res.status(201).json({ id: created.id });
}

// Explains why an update matched nothing.
async function refuse(req, role) {
  const session = await Session.findOne({ _id: req.params.id, ...involves(req.user._id) });
  if (!session) throw new AppError(404, 'Class not found');
  if (role === 'student' && !session.student.equals(req.user._id)) {
    throw new AppError(403, 'Only the student can mark a class complete');
  }
  if (session.status !== 'booked') throw new AppError(409, `This class is already ${session.status}`);
  if (role === 'cancel') throw new AppError(409, 'This class has already started, so it cannot be cancelled');
  throw new AppError(409, 'This class has not ended yet');
}

const hasEnded = () => ({ $lte: new Date(Date.now() - CLASS_LENGTH) });

export async function cancelSession(req, res) {
  await mongoose.connection.transaction(async (dbSession) => {
    const session = await Session.findOneAndUpdate(
      { _id: req.params.id, ...involves(req.user._id), status: 'booked', startTime: { $gt: new Date() } },
      { $set: { status: 'cancelled' } },
      { session: dbSession },
    );
    if (!session) await refuse(req, 'cancel');
    await releaseCredit(session.student, dbSession);
  });
  res.json({ status: 'cancelled' });
}

export async function completeSession(req, res) {
  await mongoose.connection.transaction(async (dbSession) => {
    // Matching on status "booked" is the first guard against paying twice. The
    // unique index on transactions is the second.
    const session = await Session.findOneAndUpdate(
      { _id: req.params.id, student: req.user._id, status: 'booked', startTime: hasEnded() },
      { $set: { status: 'completed' } },
      { session: dbSession, returnDocument: 'after' },
    );
    if (!session) await refuse(req, 'student');
    await payTeacher(session, dbSession);
  });
  res.json({ status: 'completed' });
}

// Either person can report a class that went wrong. The credit stays held until
// an admin decides (closeReport in adminController).
export async function disputeSession(req, res) {
  const me = req.user._id;
  await mongoose.connection.transaction(async (dbSession) => {
    const session = await Session.findOneAndUpdate(
      { _id: req.params.id, ...involves(me), status: 'booked', startTime: hasEnded() },
      { $set: { status: 'disputed' } },
      { session: dbSession },
    );
    if (!session) await refuse(req);
    const reportedUser = session.teacher.equals(me) ? session.student : session.teacher;
    await Report.create([{ reporter: me, reportedUser, reason: req.body.reason, session: session._id }], { session: dbSession });
  });
  res.json({ status: 'disputed' });
}
