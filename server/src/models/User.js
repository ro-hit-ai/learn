import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    // Which checklist items are ticked for each plan day, e.g. { "4": [0, 2] }
    dayChecks: { type: Map, of: [Number], default: {} },
    // When the learner first opened each track's plan, e.g. { ai: Date }. The Web track uses createdAt.
    trackStarts: { type: Map, of: Date, default: {} },
    // Lessons the learner marked to come back to
    reviewLater: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' }],
  },
  { timestamps: true },
);

// Never send the password hash to the client.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
