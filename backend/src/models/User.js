import mongoose from 'mongoose';

const { Schema } = mongoose;

// One slot is one hour in the week. day: 0 = Sunday ... 6 = Saturday.
// hour: 0-23 is the start hour, in India time (IST).
const slotSchema = new Schema(
  {
    day: { type: Number, required: true, min: 0, max: 6 },
    hour: { type: Number, required: true, min: 0, max: 23 },
  },
  { _id: false },
);

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    // select: false means normal queries never load the hash.
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    city: { type: String, required: true, trim: true, maxlength: 60 },
    languages: { type: [String], default: [] },
    teaches: [{ type: Schema.Types.ObjectId, ref: 'Skill' }],
    wants: [{ type: Schema.Types.ObjectId, ref: 'Skill' }],
    availability: { type: [slotSchema], default: [] },
    // credits = free to spend. heldCredits = reserved for booked classes.
    credits: { type: Number, default: 2, min: 0 },
    heldCredits: { type: Number, default: 0, min: 0 },
    // 0 means "no reviews yet", since real ratings are 1-5.
    avgRating: { type: Number, default: 0, min: 0, max: 5 },
    isBlocked: { type: Boolean, default: false },
    // Made by scripts/dummyMembers.js. Accepts every request by itself, see services/swaps.js.
    isDemo: { type: Boolean, default: false },
    // Only the empty account is left, see services/deleteAccount.js.
    isDeleted: { type: Boolean, default: false },
    // false = still has to confirm. Accounts from before this feature have no
    // value and count as confirmed, so there is deliberately no default.
    emailVerified: { type: Boolean },
    // Part of every login token. Raising it logs the user out everywhere.
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// The matching graph looks users up by the skills they teach or want.
userSchema.index({ teaches: 1 });
userSchema.index({ wants: 1 });

// What the account owner sees about themselves.
userSchema.methods.toPrivate = function toPrivate() {
  return {
    ...this.toPublic(),
    email: this.email,
    emailVerified: this.emailVerified !== false,
    role: this.role,
    credits: this.credits,
    heldCredits: this.heldCredits,
  };
};

// What everyone else sees. This is an allow-list: a new field stays hidden
// until someone adds it here on purpose.
userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id.toString(),
    name: this.name,
    city: this.city,
    languages: this.languages,
    teaches: this.teaches,
    wants: this.wants,
    availability: this.availability,
    avgRating: this.avgRating,
  };
};

// Safety net if a user document is ever sent with res.json(user) directly.
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.email;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('User', userSchema);
