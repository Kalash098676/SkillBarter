import mongoose from 'mongoose';

const { Schema } = mongoose;

const messageSchema = new Schema(
  {
    // Both user ids, sorted, so a conversation has one key from either side.
    pair: { type: String, required: true },
    from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, maxlength: 1000 },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

messageSchema.index({ pair: 1, _id: -1 });
messageSchema.index({ to: 1, readAt: 1 });
messageSchema.index({ from: 1 });

export const pairKey = (a, b) => [String(a), String(b)].sort().join('_');

export default mongoose.model('Message', messageSchema);
