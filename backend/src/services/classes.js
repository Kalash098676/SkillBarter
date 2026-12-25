import mongoose from 'mongoose';
import { Session, Swap, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { CLASS_LENGTH, upcomingStarts } from '../utils/time.js';
import { holdCredit, releaseCredit, transferCredit } from './credits.js';

export const NOTICE = 12 * 60 * 60 * 1000; // automatic classes start at least this far ahead

// Changing __v locks a document for the transaction. Two bookings that share a
// swap or a person then conflict, and MongoDB re-runs one of them, which sees
// the other's result. Reading alone would not protect us.
const lock = { $inc: { __v: 1 } };

// Returns a function that says whether both people are free at a time. Either
// could be teaching or learning somewhere else.
async function freeTimes(people, dbSession, ownId) {
  const busy = await Session.find({
    _id: { $ne: ownId },
    status: 'booked',
    startTime: { $gt: new Date(Date.now() - CLASS_LENGTH) },
    $or: [{ teacher: { $in: people } }, { student: { $in: people } }],
  }).select('startTime').session(dbSession);
  return (time) => !busy.some((session) => Math.abs(session.startTime - time) < CLASS_LENGTH);
}

function checkTime(startTime, availability, isFree) {
  if (!upcomingStarts(availability).some((start) => Number(start) === Number(startTime))) {
    throw new AppError(400, 'Choose a time when the teacher is free', { startTime: 'Choose a time from the list' });
  }
  if (!isFree(startTime)) throw new AppError(409, 'One of you already has a class at this time', { startTime: 'Choose another time' });
}

// Books the class in which this student learns, and holds the credit. Without a
// startTime it takes the first hour that fits both people.
export function createClass({ swapId, studentId, startTime, meetLink }) {
  return mongoose.connection.transaction(async (dbSession) => {
    const options = { session: dbSession, returnDocument: 'after' };
    const swap = await Swap.findOneAndUpdate({ _id: swapId, status: 'active', 'links.student': studentId }, lock, options);
    if (!swap) throw new AppError(404, 'There is no class to book here');
    const link = swap.links.find((item) => item.student.equals(studentId));

    const teacher = await User.findOneAndUpdate({ _id: link.teacher, isBlocked: false }, lock, options);
    if (!teacher) throw new AppError(409, 'This teacher is no longer available');

    const existing = await Session.exists({ swap: swap._id, teacher: teacher._id, status: { $ne: 'cancelled' } }).session(dbSession);
    if (existing) throw new AppError(409, 'This class is already booked');

    await holdCredit(studentId, dbSession); // also locks the student
    const isFree = await freeTimes([studentId, teacher._id], dbSession);

    let time = startTime;
    if (time) {
      checkTime(time, teacher.availability, isFree);
    } else {
      const student = await User.findById(studentId).select('availability').session(dbSession);
      const fits = new Set(upcomingStarts(student.availability).map(Number));
      time = upcomingStarts(teacher.availability).find((start) => start - Date.now() >= NOTICE && fits.has(Number(start)) && isFree(start));
      if (!time) throw new AppError(409, 'No hour fits both people');
    }

    const [session] = await Session.create(
      [{ swap: swap._id, teacher: teacher._id, student: studentId, skill: link.skill, startTime: time, meetLink }],
      { session: dbSession },
    );
    return session;
  });
}

// The credit stays held and the link stays the same. Returns null if this
// student has no such class ahead.
export function moveClass({ sessionId, studentId, startTime }) {
  return mongoose.connection.transaction(async (dbSession) => {
    const options = { session: dbSession, returnDocument: 'after' };
    const session = await Session.findOneAndUpdate(
      { _id: sessionId, student: studentId, status: 'booked', startTime: { $gt: new Date() } },
      { $set: { startTime, remindedUsers: [] } }, // the new time gets its own reminder
      options,
    );
    if (!session) return null;
    const teacher = await User.findOneAndUpdate({ _id: session.teacher }, lock, options);
    await User.updateOne({ _id: studentId }, lock, options);
    checkTime(startTime, teacher.availability, await freeTimes([studentId, teacher._id], dbSession, session._id));
    return session;
  });
}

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
