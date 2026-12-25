import { Skill, Swap, User } from '../models/index.js';
import { POINTS, findMatches, suggestSkills } from '../services/matching.js';
import { AppError } from '../utils/AppError.js';
import { objectId } from '../validators/swap.js';

// Only what matching needs. Email is never loaded, so it cannot leak.
const MATCH_FIELDS = 'name city languages teaches wants availability avgRating isBlocked';

export async function getMatches(req, res) {
  const me = req.user;
  const skill = objectId.optional().safeParse(req.query.skill);
  if (!skill.success) throw new AppError(400, 'Choose a skill');

  // Everyone in a cycle with me either wants what I teach or teaches what I want.
  const people = await User.find({
    _id: { $ne: me._id },
    isBlocked: false, emailVerified: { $ne: false },
    $or: [{ wants: { $in: me.teaches } }, { teaches: { $in: me.wants } }],
  })
    .select(MATCH_FIELDS)
    .lean();

  const matches = findMatches(me, people, 10, skill.data);

  const skillIds = new Set(matches.flatMap((match) => match.links.flatMap((link) => link.skills)));
  const skills = await Skill.find({ _id: { $in: [...skillIds] } }).select('name').lean();
  const nameById = new Map(skills.map((skill) => [String(skill._id), skill.name]));

  // Mark matches that already have an open swap with the same people and direction.
  const direction = (links) => links.map((link) => `${link.teacher}>${link.student}`).sort().join('|');
  const openSwaps = await Swap.find({ members: me._id, status: { $in: ['pending', 'active'] }, type: { $ne: 'credit' } }).select('links').lean();
  const open = new Set(openSwaps.map((swap) => direction(swap.links)));

  res.json({
    maxPoints: POINTS,
    matches: matches.map((match) => ({
      ...match,
      isOpen: open.has(direction(match.links)),
      members: match.members.map((user) => ({
        id: String(user._id),
        name: user.name,
        city: user.city,
        languages: user.languages,
        avgRating: user.avgRating,
      })),
      links: match.links.map((link) => ({
        ...link,
        skills: link.skills.map((id) => ({ id, name: nameById.get(id) ?? 'Removed skill' })),
      })),
    })),
  });
}

// Skills that would unlock the most new matches if this user learned them.
export async function getSuggestions(req, res) {
  const people = await User.find({ _id: { $ne: req.user._id }, isBlocked: false, emailVerified: { $ne: false } }).select('teaches wants languages availability').lean();
  const suggestions = suggestSkills(req.user, people);
  const skills = await Skill.find({ _id: { $in: suggestions.map((item) => item.skill) } }).select('name').lean();

  res.json({
    suggestions: suggestions
      .map(({ skill, ...counts }) => ({ id: skill, name: skills.find((item) => String(item._id) === skill)?.name, ...counts }))
      .filter((suggestion) => suggestion.name),
  });
}
