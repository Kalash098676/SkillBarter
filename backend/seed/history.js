// Completed classes for the sample users, so the Ripple Tree has something to
// show. It only adds data: npm run seed:history is safe on an existing database.
import mongoose from 'mongoose';
import { Review, Session, Skill, Swap, Transaction, User } from '../src/models/index.js';

const MEET_LINK = 'https://meet.google.com/abc-demo-xyz'; // also marks these classes
const DAY = 24 * 60 * 60 * 1000;

// Public Speaking, starting from Neha:
//   Neha -> Ishita -> Fatima -> Arjun, Meera
//        -> Dev
const classes = [
  { daysAgo: 60, teacher: 'dev', student: 'kabir', rating: 4 }, // before Dev learned it: not part of the ripple
  { daysAgo: 50, teacher: 'neha', student: 'ishita', rating: 5, comment: 'Clear, kind and very practical.' },
  { daysAgo: 45, teacher: 'neha', student: 'dev', rating: 4, comment: 'I can finally speak without reading my notes.' },
  { daysAgo: 38, teacher: 'ishita', student: 'fatima', rating: 5 },
  { daysAgo: 30, teacher: 'fatima', student: 'arjun', rating: 4 },
  { daysAgo: 24, teacher: 'fatima', student: 'meera', rating: 5, comment: 'Great energy.' },
  { daysAgo: 15, teacher: 'arjun', student: 'neha', rating: 5 }, // back to Neha: must not loop
];

export async function addHistory() {
  if (await Session.exists({ meetLink: MEET_LINK })) throw new Error('Sample classes were already added.');

  const skill = await Skill.findOne({ name: 'Public Speaking' });
  const emails = [...new Set(classes.flatMap((c) => [c.teacher, c.student]))].map((name) => `${name}@example.com`);
  const users = await User.find({ email: { $in: emails } }).select('+email');
  if (!skill || users.length !== emails.length) throw new Error('Sample users are missing. Run "npm run seed" first.');
  const idOf = (name) => users.find((user) => user.email === `${name}@example.com`)._id;

  await mongoose.connection.transaction(async (session) => {
    const save = async (Model, doc) => (await Model.create([doc], { session }))[0];
    for (const { daysAgo, rating, comment, ...names } of classes) {
      const teacher = idOf(names.teacher);
      const student = idOf(names.student);
      const swap = await save(Swap, {
        type: 'credit',
        members: [student, teacher],
        links: [{ teacher, student, skill: skill._id }],
        acceptedBy: [student, teacher],
        status: 'completed',
      });
      const lesson = await save(Session, {
        swap: swap._id, teacher, student, skill: skill._id, meetLink: MEET_LINK, status: 'completed',
        startTime: new Date(Date.now() - daysAgo * DAY),
      });
      await save(Transaction, { session: lesson._id, from: student, to: teacher, amount: 1 });
      await save(Review, { session: lesson._id, reviewer: student, reviewee: teacher, rating, comment });
      await User.updateOne({ _id: teacher }, { $inc: { credits: 1 } }, { session });
      await User.updateOne({ _id: student }, { $inc: { credits: -1 } }, { session });
    }
    for (const user of users) {
      const [result] = await Review.aggregate([
        { $match: { reviewee: user._id } },
        { $group: { _id: null, average: { $avg: '$rating' } } },
      ]).session(session);
      if (result) await User.updateOne({ _id: user._id }, { $set: { avgRating: result.average } }, { session });
    }
    const overdrawn = await User.countDocuments({ _id: { $in: users.map((user) => user._id) }, credits: { $lt: 0 } }).session(session);
    if (overdrawn) throw new Error('A sample user has no credits left. Run "npm run seed:reset" for fresh data.');
  });
  return classes.length;
}
