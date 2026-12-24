import mongoose from 'mongoose';

const { Schema } = mongoose;
const userRef = { type: Schema.Types.ObjectId, ref: 'User', required: true };

const linkSchema = new Schema(
  {
    teacher: userRef,
    student: userRef,
    skill: { type: Schema.Types.ObjectId, ref: 'Skill', required: true },
  },
  { _id: false },
);

// Members and links expected for each type. A credit class is one-way.
const SHAPE = {
  direct: { members: 2, links: 2 },
  circle: { members: 3, links: 3 },
  credit: { members: 2, links: 1 },
};

const swapSchema = new Schema(
  {
    type: { type: String, enum: Object.keys(SHAPE), required: true },
    members: [userRef],
    links: [linkSchema],
    acceptedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: {
      type: String,
      enum: ['pending', 'active', 'completed', 'rejected', 'cancelled'],
      default: 'pending',
    },
    // Same people, same skills, same direction = same key. Filled in below.
    key: { type: String, required: true },
  },
  { timestamps: true },
);

swapSchema.pre('validate', function checkShape() {
  const shape = SHAPE[this.type];
  if (!shape) return; // the enum validator reports this one

  const members = new Set(this.members.map(String));
  if (members.size !== shape.members || this.members.length !== shape.members) {
    this.invalidate('members', `A ${this.type} swap needs ${shape.members} different members`);
  }
  if (this.links.length !== shape.links) {
    this.invalidate('links', `A ${this.type} swap needs ${shape.links} link(s)`);
  }
  for (const link of this.links) {
    const teacher = String(link.teacher);
    const student = String(link.student);
    if (teacher === student || !members.has(teacher) || !members.has(student)) {
      this.invalidate('links', 'Each link must join two different members of the swap');
    }
  }
  this.key = `${this.type}:${this.links.map((l) => `${l.teacher}>${l.student}:${l.skill}`).sort().join('|')}`;
  if (this.acceptedBy.some((id) => !members.has(String(id)))) {
    this.invalidate('acceptedBy', 'Only members can accept a swap');
  }
});

swapSchema.index({ members: 1, status: 1 });
// Only one open request per swap, even if two members send it together.
swapSchema.index({ key: 1 }, { unique: true, partialFilterExpression: { status: { $in: ['pending', 'active'] } } });

export default mongoose.model('Swap', swapSchema);
