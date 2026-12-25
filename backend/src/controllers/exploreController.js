import { z } from 'zod';
import { isProduction } from '../config/env.js';
import { Skill, User } from '../models/index.js';
import { countCycles } from '../services/matching.js';
import { AppError } from '../utils/AppError.js';

const skillName = z.string('Choose a skill').trim().min(1, 'Choose a skill').max(60, 'Choose a skill');
const querySchema = z
  .object({ teach: skillName, want: skillName })
  .refine(({ teach, want }) => teach !== want, 'Choose two different skills');

// GET /api/explore?teach=Guitar&want=Python  Open to visitors without a login,
// so it answers with three numbers and nothing about any person.
export async function explore(req, res) {
  const query = querySchema.safeParse({ teach: req.query.teach, want: req.query.want });
  if (!query.success) throw new AppError(400, query.error.issues[0].message);

  const { teach, want } = query.data;
  const skills = await Skill.find({ name: { $in: [teach, want] } }).select('name').lean();
  const idOf = (name) => skills.find((skill) => skill.name === name)?._id;
  if (!idOf(teach) || !idOf(want)) throw new AppError(404, 'SkillCircle does not have one of these skills yet');

  // Only real members who can swap today. In production the public sample
  // accounts of the seed script do not count either.
  const people = await User.find({
    role: { $ne: 'admin' },
    isDemo: { $ne: true },
    isBlocked: { $ne: true },
    isDeleted: { $ne: true },
    emailVerified: { $ne: false },
    ...(isProduction && { email: { $not: /@example\.com$/ } }),
    $or: [{ wants: idOf(teach) }, { teaches: idOf(want) }],
  })
    .select('teaches wants')
    .lean();

  const visitor = { _id: 'visitor', teaches: [idOf(teach)], wants: [idOf(want)] };
  res.json({
    teachers: people.filter((person) => person.teaches.some((id) => id.equals(idOf(want)))).length,
    ...countCycles(visitor, people),
  });
}
