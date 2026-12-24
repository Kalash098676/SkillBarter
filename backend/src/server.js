import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { startReminders } from './services/reminders.js';

try {
  await connectDB();
  console.log('MongoDB connected');
} catch (err) {
  console.error(`Could not connect to MongoDB: ${err.message}`);
  console.error('Using the local database? Run "npm run db" in another terminal first.');
  process.exit(1);
}

const server = createApp().listen(env.PORT, (err) => {
  if (err) {
    console.error(`Could not start on port ${env.PORT}: ${err.message}`);
    process.exit(1);
  }
  console.log(`API running on http://localhost:${env.PORT}`);
});

const reminders = startReminders();

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    reminders.stop();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
}
