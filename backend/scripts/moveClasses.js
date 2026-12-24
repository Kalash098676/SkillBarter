// Testing helpers, never for production:
//   npm run finish-classes  moves booked classes into the past, to test "mark complete"
//   npm run soon-classes    moves the next booked class to 50 minutes from now, to test reminders
import { connectDB, disconnectDB } from '../src/config/db.js';
import { isProduction } from '../src/config/env.js';
import { Session } from '../src/models/index.js';

const HOUR = 60 * 60 * 1000;
const target = process.argv[2];

if (isProduction || !['past', 'soon'].includes(target)) {
  console.error('This script is only for local testing. Use npm run finish-classes or npm run soon-classes.');
  process.exit(1);
}

await connectDB();
const booked = await Session.find({ status: 'booked', startTime: { $gt: new Date(Date.now() - HOUR) } }).sort({ startTime: 1 });
const toMove = target === 'past' ? booked : booked.slice(0, 1);
for (const [i, session] of toMove.entries()) {
  // Past classes go one hour apart, so nobody has two at the same time.
  const offset = target === 'past' ? -(toMove.length - i + 1) * HOUR : (50 / 60) * HOUR;
  session.startTime = new Date(Date.now() + offset);
  session.remindedUsers = [];
  await session.save();
}
console.log(`Moved ${toMove.length} booked class(es).`);
await disconnectDB();
