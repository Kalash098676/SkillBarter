import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { addNewSkills } from './services/newSkills.js';
import { startReminders } from './services/reminders.js';
import { startDemoMembers } from './services/swaps.js';

try {
  await connectDB();
  console.log('MongoDB connected');
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  console.error('Using the local database? Run "npm run db" in another terminal first.');
  process.exit(1);
}

// The site also works without them, so a problem here must not stop it.
try {
  const added = await addNewSkills();
  if (added > 0) console.log(`Added ${added} new skills`);
} catch (err) {
  console.error(`Could not add the new skills: ${err.message}`);
}

const server = createApp().listen(env.PORT, (err) => {
  if (err) {
    console.error(`Could not start on port ${env.PORT}: ${err.message}`);
    process.exit(1);
  }
  console.log(`API running on http://localhost:${env.PORT}`);
});

const reminders = startReminders();
const demoMembers = startDemoMembers();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    reminders.stop();
    demoMembers.stop();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
