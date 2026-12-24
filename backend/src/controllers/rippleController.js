import { Session, Skill, User } from '../models/index.js';
import { buildRipple } from '../services/ripple.js';

export async function getRipple(req, res) {
  const me = req.user._id;
  const taught = await Session.distinct('skill', { teacher: me, status: 'completed' });
  const [sessions, skills] = await Promise.all([
    Session.find({ skill: { $in: taught }, status: 'completed' }).select('teacher student skill startTime'),
    Skill.find({ _id: { $in: taught } }).select('name').lean(),
  ]);

  const ripples = taught.map((skill) => ({
    skill,
    ...buildRipple(me, sessions.filter((session) => session.skill.equals(skill))),
  }));

  const everyone = new Set(ripples.flatMap((ripple) => ripple.reachedIds));
  const users = await User.find({ _id: { $in: [...everyone] } }).select('name').lean();
  const names = new Map(users.map((user) => [String(user._id), user.name]));
  const withName = (node) => ({
    ...node,
    name: node.id === req.user.id ? req.user.name : (names.get(node.id) ?? 'Former member'),
    children: node.children.map(withName),
  });

  res.json({
    totalPeople: everyone.size,
    skills: ripples
      .map(({ skill, tree, reachedIds }) => ({
        id: String(skill),
        name: skills.find((item) => item._id.equals(skill))?.name ?? 'Removed skill',
        people: reachedIds.length,
        tree: withName(tree),
      }))
      .sort((a, b) => b.people - a.people || a.name.localeCompare(b.name)),
  });
}
