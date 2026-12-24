import mongoose from 'mongoose';

const { Schema } = mongoose;

const reportSchema = new Schema(
  {
    reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reportedUser: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    reason: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    // Set when the report is about one class (a dispute).
    session: { type: Schema.Types.ObjectId, ref: 'Session' },
    status: { type: String, enum: ['open', 'resolved', 'dismissed'], default: 'open', index: true },
  },
  { timestamps: true },
);

export default mongoose.model('Report', reportSchema);
