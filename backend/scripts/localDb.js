// Runs a real MongoDB on this computer without installing it.
// It is a one-member replica set, because transactions need one.
// Data is kept in backend/.localdb. Press Ctrl+C to stop.
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const PORT = 27017;
const dbPath = fileURLToPath(new URL('../.localdb', import.meta.url));
await mkdir(dbPath, { recursive: true });

console.log('Starting local MongoDB (the first run downloads it, please wait)...');

let replSet;
try {
  replSet = await MongoMemoryReplSet.create({
    replSet: { name: 'rs0', count: 1, storageEngine: 'wiredTiger' },
    // Antivirus can make the very first launch slow, so wait up to a minute.
    instanceOpts: [{ port: PORT, dbPath, launchTimeout: 60_000 }],
  });
} catch (err) {
  console.error(`Could not start MongoDB: ${err.message}`);
  console.error(`Is something else already using port ${PORT}?`);
  process.exit(1);
}

console.log(`MongoDB ready on port ${PORT}. Keep this terminal open.`);

let stopping = false;
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    if (stopping) return;
    stopping = true;
    await replSet.stop({ doCleanup: false }); // keep the data files
    process.exit(0);
  });
}
