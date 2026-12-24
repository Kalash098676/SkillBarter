import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    category: { type: String, required: true, trim: true, maxlength: 50 },
  },
  { timestamps: true },
);

// strength: 2 ignores case, so "Guitar" and "guitar" cannot both exist.
skillSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default mongoose.model('Skill', skillSchema);
