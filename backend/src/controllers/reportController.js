import { Report, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

export async function reportUser(req, res) {
  const reporter = req.user._id;
  const reportedUser = req.params.id;
  if (reporter.equals(reportedUser)) throw new AppError(400, 'You cannot report yourself');
  if (!(await User.exists({ _id: reportedUser, isDeleted: { $ne: true } }))) throw new AppError(404, 'Member not found');
  if (await Report.exists({ reporter, reportedUser, status: 'open', session: null })) {
    throw new AppError(409, 'You already reported this member. An admin will review it.');
  }
  await Report.create({ reporter, reportedUser, reason: req.body.reason });
  res.status(201).json({ ok: true });
}
