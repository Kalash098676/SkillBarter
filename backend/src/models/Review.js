import mongoose from 'mongoose';

const { Schema } = mongoose;

const reviewSchema = new Schema(
  {
    // unique: only the student can review, so one review per session is the limit.
    session: { type: Schema.Types.ObjectId, ref: 'Session', required: true, unique: true },
    reviewer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reviewee: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: 'Rating must be a whole number' },
    },
    comment: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

export default mongoose.model('Review', reviewSchema);
