// npm run seed:history  adds sample completed classes without deleting anything
import { connectDB, disconnectDB } from '../src/config/db.js';
import { isProduction } from '../src/config/env.js';
import { addHistory } from './history.js';

try {
  if (isProduction) throw new Error('Refusing to add sample data in production.');
  await connectDB();
  console.log(`Added ${await addHistory()} completed classes. Log in as neha@example.com to see a Ripple Tree.`);
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
