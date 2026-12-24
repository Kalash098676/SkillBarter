// npm run make-admin -- someone@example.com
// Gives admin rights to an account that is already registered.
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/index.js';

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error('Usage: npm run make-admin -- someone@example.com');
  process.exit(1);
}
await connectDB();
const { matchedCount } = await User.updateOne({ email }, { $set: { role: 'admin' } });
console.log(matchedCount ? `${email} is now an admin.` : `No account uses ${email}. Register it first.`);
process.exitCode = matchedCount ? 0 : 1;
await disconnectDB();
