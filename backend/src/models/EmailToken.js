import mongoose from 'mongoose';

const { Schema } = mongoose;

// A one-time link sent by email. Only a hash is stored, so somebody who reads
// the database still cannot use the links.
const emailTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['verify', 'reset'], required: true },
  tokenHash: { type: String, required: true, unique: true },
  createdAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
});

// One live link per person and type: asking again replaces the old link.
emailTokenSchema.index({ user: 1, type: 1 }, { unique: true });
// MongoDB deletes expired links by itself.
emailTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('EmailToken', emailTokenSchema);
