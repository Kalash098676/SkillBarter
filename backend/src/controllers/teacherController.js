import { User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { objectId } from '../validators/swap.js';

// GET /api/teachers?skill=<id>  Everyone who teaches a skill, best rated first.
export async function listTeachers(req, res) {
  const skill = objectId.safeParse(req.query.skill);
  if (!skill.success) throw new AppError(400, 'Choose a skill');

  const teachers = await User.find({ teaches: skill.data, isBlocked: false, emailVerified: { $ne: false }, _id: { $ne: req.user._id } })
    .select('name city languages avgRating')
    .sort({ avgRating: -1, name: 1 })
    .limit(50)
    .lean();
  res.json({ teachers: teachers.map(({ _id, ...teacher }) => ({ id: String(_id), ...teacher })) });
}
