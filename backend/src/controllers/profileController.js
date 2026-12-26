import { LANGUAGES } from '../config/languages.js';
import { CATEGORIES } from '../config/skills.js';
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
  res.json({ skills, languages: LANGUAGES, categories: CATEGORIES, maxSkills: MAX_SKILLS });
}

const NEW_SKILLS_A_DAY = 5;
const DAY = 24 * 60 * 60 * 1000;

// "Java Script", "java-script" and "JavaScript" are one skill, "C" and "C++" are two.
const plainName = (name) => name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]/gu, '');

// A member adds a skill that is missing. Everybody can choose it from then on,
// because a swap needs two people with the same skill. If the skill exists, the
// member simply gets that one.
export async function addSkill(req, res) {
  const { name, category } = req.body;
  const find = async () => {
    const skills = await Skill.find().select('name category').lean();
    return skills.find((skill) => plainName(skill.name) === plainName(name));
  };
  const existing = await find();
  if (existing) return res.json({ skill: existing, isNew: false });

  const today = await Skill.countDocuments({ addedBy: req.user._id, createdAt: { $gt: new Date(Date.now() - DAY) } });
  if (today >= NEW_SKILLS_A_DAY) throw new AppError(429, `You can add ${NEW_SKILLS_A_DAY} new skills a day. Please add more tomorrow.`);
  try {
    const { _id } = await Skill.create({ name, category, addedBy: req.user._id });
    return res.status(201).json({ skill: { _id, name, category }, isNew: true });
  } catch (err) {
    if (err.code !== 11000) throw err;
    return res.json({ skill: await find(), isNew: false }); // somebody added it a moment ago
  }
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
