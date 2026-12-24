import mongoose from 'mongoose';

const { Schema } = mongoose;

const transactionSchema = new Schema(
  {
    // unique: the database itself refuses a second transfer for one session,
    // even if two "complete" requests arrive at the same moment.
    session: { type: Schema.Types.ObjectId, ref: 'Session', required: true, unique: true },
    from: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    to: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true, min: 1 },
  },
  { timestamps: true },
);

export default mongoose.model('Transaction', transactionSchema);
