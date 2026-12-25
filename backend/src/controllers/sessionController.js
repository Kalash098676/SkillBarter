import mongoose from 'mongoose';
import { Report, Review, Session, Swap } from '../models/index.js';
import { createClass, moveClass, payTeacher } from '../services/classes.js';
import { releaseCredit } from '../services/credits.js';
import { notifyMoved } from '../services/notify.js';
import { createVideoLink } from '../services/videoLinks.js';
import { AppError } from '../utils/AppError.js';
import { CLASS_LENGTH } from '../utils/time.js';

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
        swap: String(session.swap),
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
  const { swap: swapId, startTime, meetLink } = req.body;
  const mine = await Swap.exists({ _id: swapId, status: 'active', 'links.student': req.user._id });
  if (!mine) throw new AppError(404, 'There is no class to book here'); // before a video room is made
  const created = await createClass({ swapId, studentId: req.user._id, startTime, meetLink: meetLink ?? (await createVideoLink()) });
  res.status(201).json({ id: created.id });
}

// The student chooses another time. The video link stays the same.
export async function moveSession(req, res) {
  const moved = await moveClass({ sessionId: req.params.id, studentId: req.user._id, startTime: req.body.startTime });
  if (!moved) await refuse(req, 'move');
  notifyMoved(moved._id);
  res.json({ startTime: moved.startTime });
}

// Explains why an update matched nothing.
async function refuse(req, role) {
  const session = await Session.findOne({ _id: req.params.id, ...involves(req.user._id) });
  if (!session) throw new AppError(404, 'Class not found');
  if (role !== 'cancel' && role && !session.student.equals(req.user._id)) {
    throw new AppError(403, role === 'move' ? 'Only the student can change the time' : 'Only the student can mark a class complete');
  }
  if (session.status !== 'booked') throw new AppError(409, `This class is already ${session.status}`);
  if (role === 'move') throw new AppError(409, 'This class has already started, so its time cannot be changed');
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
