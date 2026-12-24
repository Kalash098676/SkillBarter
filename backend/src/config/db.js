import mongoose from 'mongoose';
import * as models from '../models/index.js';
import { env } from './env.js';

export async function connectDB(uri = env.MONGODB_URI) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  // Build the unique indexes before serving requests. They are what stops
  // duplicate emails, duplicate reviews and double credit transfers.
  await Promise.all(Object.values(models).map((model) => model.init()));
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
