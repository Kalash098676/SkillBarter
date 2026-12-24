import { LANGUAGES } from '../config/languages.js';
import { Skill, User } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { MAX_SKILLS } from '../validators/profile.js';

export const skillFields = [
  { path: 'teaches', select: 'name category' },
  { path: 'wants', select: 'name category' },
];

// Everything the profile form lets people choose from.
export async function getOptions(_req, res) {
  const skills = await Skill.find().select('name category').sort({ category: 1, name: 1 }).lean();
  res.json({ skills, languages: LANGUAGES, maxSkills: MAX_SKILLS });
}

export async function updateProfile(req, res) {
  const { teaches, wants } = req.body;

  // The two lists never overlap (checked in the schema), so the counts must match.
  const known = await Skill.countDocuments({ _id: { $in: [...teaches, ...wants] } });
  if (known !== teaches.length + wants.length) {
    throw new AppError(400, 'A skill you chose is no longer available. Reload the page and choose again.');
  }

  // Always the logged-in user's own id, never one sent by the browser.
  // $set touches only profile fields, so credits cannot be overwritten here.
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: req.body },
    { returnDocument: 'after', runValidators: true },
  ).populate(skillFields);

  res.json({ user: user.toPrivate() });
}
