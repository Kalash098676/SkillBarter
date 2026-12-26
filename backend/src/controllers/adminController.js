import mongoose from 'mongoose';
import { Report, Session, Skill, Swap, User } from '../models/index.js';
import { cancelFutureClasses, payTeacher } from '../services/classes.js';
import { releaseCredit } from '../services/credits.js';
import { AppError } from '../utils/AppError.js';

const transaction = (work) => mongoose.connection.transaction(work);
const LIST_LIMIT = 50;

// ---- Overview ----

export async function getOverview(_req, res) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const members = { isDeleted: { $ne: true }, isDemo: { $ne: true }, role: { $ne: 'admin' } };
  const [memberCount, newMembers, openReports, waitingSwaps, activeSwaps, upcomingClasses, completedClasses] = await Promise.all([
    User.countDocuments(members),
    User.countDocuments({ ...members, createdAt: { $gte: weekAgo } }),
    Report.countDocuments({ status: 'open' }),
    Swap.countDocuments({ status: 'pending' }),
    Swap.countDocuments({ status: 'active' }),
    Session.countDocuments({ status: 'booked', startTime: { $gt: now } }),
    Session.countDocuments({ status: 'completed' }),
  ]);
  res.json({ members: memberCount, newMembers, openReports, waitingSwaps, activeSwaps, upcomingClasses, completedClasses });
}

// ---- Skills ----

export async function listSkills(_req, res) {
  const count = (field) => User.aggregate([{ $unwind: `$${field}` }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  const [skills, teaching, learning] = await Promise.all([
    Skill.find().select('name category addedBy').sort({ category: 1, name: 1 }).populate('addedBy', 'name').lean(),
    count('teaches'),
    count('wants'),
  ]);
  const toMap = (rows) => new Map(rows.map((row) => [String(row._id), row.n]));
  const [teachers, learners] = [toMap(teaching), toMap(learning)];
  res.json({
    skills: skills.map(({ _id, name, category, addedBy }) => ({
      id: String(_id), name, category, addedBy: addedBy?.name ?? null, teachers: teachers.get(String(_id)) ?? 0, learners: learners.get(String(_id)) ?? 0,
    })),
  });
}

async function saveSkill(work) {
  try {
    return await work();
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'This skill already exists', { name: 'This skill already exists' });
    throw err;
  }
}

// Reuses an existing category's spelling, so "music" joins "Music".
async function withKnownCategory({ name, category }) {
  const known = await Skill.distinct('category');
  return { name, category: known.find((item) => item.toLowerCase() === category.toLowerCase()) ?? category };
}

export async function createSkill(req, res) {
  const skill = await saveSkill(async () => Skill.create(await withKnownCategory(req.body)));
  res.status(201).json({ id: skill.id });
}

export async function updateSkill(req, res) {
  const changes = await withKnownCategory(req.body);
  const skill = await saveSkill(() => Skill.findByIdAndUpdate(req.params.id, { $set: changes }));
  if (!skill) throw new AppError(404, 'Skill not found');
  res.json({ id: skill.id });
}

export async function deleteSkill(req, res) {
  const id = req.params.id;
  await transaction(async (dbSession) => {
    if (await Swap.exists({ 'links.skill': id, status: { $in: ['pending', 'active'] } }).session(dbSession)) {
      throw new AppError(409, 'An open swap uses this skill. Rename it, or wait until the swap ends.');
    }
    const { deletedCount } = await Skill.deleteOne({ _id: id }, { session: dbSession });
    if (!deletedCount) throw new AppError(404, 'Skill not found');
    await User.updateMany({ $or: [{ teaches: id }, { wants: id }] }, { $pull: { teaches: id, wants: id } }, { session: dbSession });
  });
  res.status(204).end();
}

// ---- Reports ----

export async function listReports(req, res) {
  const status = req.query.status === 'closed' ? { $ne: 'open' } : 'open';
  const reports = await Report.find({ status })
    .sort({ createdAt: status === 'open' ? 1 : -1 }) // oldest open report first
    .limit(LIST_LIMIT)
    .populate([
      { path: 'reporter', select: 'name' },
      { path: 'reportedUser', select: 'name isBlocked isDeleted role' },
      {
        path: 'session',
        populate: [{ path: 'teacher', select: 'name' }, { path: 'student', select: 'name' }, { path: 'skill', select: 'name' }],
      },
    ]);
  res.json({
    reports: reports.map(({ id, reason, status: state, createdAt, reporter, reportedUser, session }) => ({
      id,
      reason,
      status: state,
      createdAt,
      reporter: { id: reporter.id, name: reporter.name },
      reportedUser: { id: reportedUser.id, name: reportedUser.name, isBlocked: reportedUser.isBlocked, isDeleted: reportedUser.isDeleted, role: reportedUser.role },
      session: session && {
        status: session.status,
        skill: session.skill?.name ?? 'Removed skill',
        startTime: session.startTime,
        teacher: session.teacher.name,
        student: session.student.name,
      },
    })),
  });
}

// resolve / dismiss: for reports about a person.
// pay / refund: for a disputed class, where a held credit must go somewhere.
export async function closeReport(req, res) {
  const { action } = req.body;
  await transaction(async (dbSession) => {
    const report = await Report.findOneAndUpdate(
      { _id: req.params.id, status: 'open' },
      { $set: { status: action === 'dismiss' ? 'dismissed' : 'resolved' } },
      { session: dbSession },
    );
    if (!report) throw new AppError(409, 'This report is already closed');

    const isDispute = Boolean(report.session);
    if (isDispute !== ['pay', 'refund'].includes(action)) {
      throw new AppError(400, isDispute ? 'Decide who gets the credit' : 'This report has no class to decide');
    }
    if (!isDispute) return;

    const session = await Session.findOneAndUpdate(
      { _id: report.session, status: 'disputed' },
      { $set: { status: action === 'pay' ? 'completed' : 'cancelled' } },
      { session: dbSession, returnDocument: 'after' },
    );
    if (!session) throw new AppError(409, 'This class was already decided');
    if (action === 'pay') await payTeacher(session, dbSession);
    else await releaseCredit(session.student, dbSession);
  });
  res.json({ ok: true });
}

// ---- Members ----

export async function listUsers(req, res) {
  const search = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 60) : '';
  const literal = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); // user text must not act as a regex
  const users = await User.find({ isDeleted: { $ne: true }, ...(search && { name: { $regex: literal, $options: 'i' } }) })
    .select('name city role isBlocked avgRating createdAt')
    .sort({ createdAt: -1 })
    .limit(LIST_LIMIT + 1)
    .lean();
  res.json({
    hasMore: users.length > LIST_LIMIT,
    users: users.slice(0, LIST_LIMIT).map(({ _id, ...user }) => ({ id: String(_id), ...user })),
  });
}

// Blocking also ends the person's open swaps, so nobody waits for them.
export async function blockUser(req, res) {
  await transaction(async (dbSession) => {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: { $ne: 'admin' } },
      { $set: { isBlocked: true } },
      { session: dbSession },
    );
    if (!user) throw new AppError(409, 'This account does not exist or is an admin, so it cannot be blocked');

    const open = { members: user._id, status: { $in: ['pending', 'active'] } };
    const swaps = await Swap.find(open).select('_id').session(dbSession);
    const ids = swaps.map((swap) => swap._id);
    await Swap.updateMany({ _id: { $in: ids } }, { $set: { status: 'cancelled' } }, { session: dbSession });
    await cancelFutureClasses(ids, dbSession);
  });
  res.json({ isBlocked: true });
}

export async function unblockUser(req, res) {
  const user = await User.findOneAndUpdate({ _id: req.params.id, isDeleted: { $ne: true } }, { $set: { isBlocked: false } });
  if (!user) throw new AppError(404, 'Member not found');
  res.json({ isBlocked: false });
}
