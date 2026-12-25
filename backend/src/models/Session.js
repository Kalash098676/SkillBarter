import mongoose from 'mongoose';
import { VIDEO_LINK } from '../services/videoLinks.js';

const { Schema } = mongoose;

export const SESSION_MINUTES = 60;

const sessionSchema = new Schema(
  {
    swap: { type: Schema.Types.ObjectId, ref: 'Swap', required: true },
    teacher: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    skill: { type: Schema.Types.ObjectId, ref: 'Skill', required: true },
    startTime: { type: Date, required: true },
    // Minutes. Every class is exactly one hour, which equals one credit.
    duration: { type: Number, enum: [SESSION_MINUTES], default: SESSION_MINUTES, immutable: true },
    meetLink: {
      type: String,
      required: true,
      match: [VIDEO_LINK, 'This is not a valid video link'],
    },
    status: {
      type: String,
      enum: ['booked', 'completed', 'cancelled', 'disputed'],
      default: 'booked',
    },
    // Who already got the reminder email for this class.
    remindedUsers: { type: [Schema.Types.ObjectId], default: [] },
  },
  { timestamps: true },
);

sessionSchema.virtual('endTime').get(function endTime() {
  return new Date(this.startTime.getTime() + SESSION_MINUTES * 60 * 1000);
});

// Two booked classes can never share a start time for the same person in the
// same role. Teaching and learning at once is checked in bookSession.
const whenBooked = { unique: true, partialFilterExpression: { status: 'booked' } };
sessionSchema.index({ teacher: 1, startTime: 1 }, whenBooked);
sessionSchema.index({ student: 1, startTime: 1 }, whenBooked);

// Each link of a swap has one class, unless that class was cancelled.
sessionSchema.index(
  { swap: 1, teacher: 1 },
  { unique: true, partialFilterExpression: { status: { $in: ['booked', 'completed', 'disputed'] } } },
);

// Ripple Tree: which skills a person taught, then every completed class of them.
sessionSchema.index({ teacher: 1, status: 1, skill: 1 });
sessionSchema.index({ skill: 1, status: 1 });
// Reminder job: booked classes starting soon.
sessionSchema.index({ status: 1, startTime: 1 });

export default mongoose.model('Session', sessionSchema);
