import mongoose from 'mongoose';

const { Schema } = mongoose;

// A one-time link or code sent by email. Only a hash is stored, so somebody who
// reads the database still cannot use them.
const emailTokenSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['verify', 'reset'], required: true },
  tokenHash: { type: String, required: true, unique: true },
  tries: { type: Number, default: 0 }, // only counted for codes
  createdAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
});

// One of each type per person: asking again replaces the old one.
emailTokenSchema.index({ user: 1, type: 1 }, { unique: true });
// MongoDB deletes expired ones by itself.
emailTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('EmailToken', emailTokenSchema);
