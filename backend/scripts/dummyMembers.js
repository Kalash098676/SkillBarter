// Test members for trying out matches, swaps and chat on a site without members.
//   npm run dummy:add -- you@gmail.com skillcircle
//   npm run dummy:remove -- you@gmail.com skillcircle
// The last word is the database name. Without it, the one in .env is used.
//
// Their emails are "plus addresses" of yours (you+dummy-priya@gmail.com), so
// reminders and reset links reach your inbox and not a stranger's.
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { users } from '../seed/data.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { EmailToken, Message, Report, Review, Session, Skill, Swap, Transaction, User } from '../src/models/index.js';

const [action, email = '', database] = process.argv.slice(2);
const [, local, domain] = email.trim().toLowerCase().match(/^([^@+\s]+)@([^@\s]+)$/) ?? [];
if (!['add', 'remove'].includes(action) || !local) {
  console.error('Usage: npm run dummy:add -- you@gmail.com [database]   or   npm run dummy:remove -- you@gmail.com [database]');
  process.exit(1);
}
const addressOf = (name) => `${local}+dummy-${name.split(' ')[0].toLowerCase()}@${domain}`;
const emails = users.map((user) => addressOf(user.name));

async function add() {
  const skills = new Map((await Skill.find().lean()).map((skill) => [skill.name, skill._id]));
  const toIds = (names) => names.filter((name) => skills.has(name)).map((name) => skills.get(name));
  if (await User.exists({ email: { $in: emails } })) throw new Error('The dummy members are already there. Remove them first.');

  // Random and shown once, because this may be a public site.
  const password = randomBytes(9).toString('base64url');
  const passwordHash = await bcrypt.hash(password, 12);
  await User.create(users.map((user) => ({
    ...user,
    name: `${user.name} (Demo)`, // so real visitors are not misled
    email: addressOf(user.name),
    teaches: toIds(user.teaches),
    wants: toIds(user.wants),
    passwordHash,
    emailVerified: true,
    isDemo: true, // accepts every request by itself
  })));
  console.log(`Added ${users.length} dummy members. Log in as ${emails[0]}, password: ${password}`);
}

async function remove() {
  await mongoose.connection.transaction(async (session) => {
    const options = { session };
    const ids = (await User.find({ email: { $in: emails } }, '_id', options)).map((user) => user._id);
    const isDummy = { $in: ids };
    const swaps = (await Swap.find({ members: isDummy }, '_id', options)).map((swap) => swap._id);
    const classes = await Session.find({ swap: { $in: swaps } }, null, options);

    // Real members get back the credit held for a class that now disappears.
    for (const { status, student } of classes) {
      if (!['booked', 'disputed'].includes(status)) continue;
      await User.updateOne({ _id: student, heldCredits: { $gte: 1 } }, { $inc: { credits: 1, heldCredits: -1 } }, options);
    }
    const classIds = { $in: classes.map((item) => item._id) };
    const rated = await Review.distinct('reviewee', { session: classIds }).session(session);
    await Review.deleteMany({ session: classIds }, options);
    for (const reviewee of rated) {
      const [average] = await Review.aggregate([{ $match: { reviewee } }, { $group: { _id: null, value: { $avg: '$rating' } } }]).session(session);
      await User.updateOne({ _id: reviewee }, { $set: { avgRating: average?.value ?? 0 } }, options);
    }
    await Transaction.deleteMany({ session: classIds }, options);
    await Report.deleteMany({ $or: [{ reporter: isDummy }, { reportedUser: isDummy }, { session: classIds }] }, options);
    await Session.deleteMany({ _id: classIds }, options);
    await Swap.deleteMany({ _id: { $in: swaps } }, options);
    await Message.deleteMany({ $or: [{ from: isDummy }, { to: isDummy }] }, options);
    await EmailToken.deleteMany({ user: isDummy }, options);
    await User.deleteMany({ _id: isDummy }, options);
    console.log(`Removed ${ids.length} dummy members and ${swaps.length} swaps with them. Real members were kept.`);
  });
}

try {
  const uri = new URL(env.MONGODB_URI);
  if (database) uri.pathname = `/${database}`;
  const { name } = await connectDB(uri.href);
  console.log(`Database: ${name}`);
  await (action === 'add' ? add() : remove());
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
