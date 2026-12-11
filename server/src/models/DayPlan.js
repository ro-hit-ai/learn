import mongoose from 'mongoose';

const dayPlanSchema = new mongoose.Schema({
  // Which track's plan this day belongs to. Days from before tracks existed are 'core'.
  track: { type: String, enum: ['ai', 'core', 'senior'], default: 'core' },
  day: { type: Number, required: true, min: 1, max: 120 },
  title: { type: String, required: true },
  goals: [String],
  lessonSlugs: [String],
  practiceTasks: [String],
  checklist: [String],
});

dayPlanSchema.index({ track: 1, day: 1 }, { unique: true });

export const DayPlan = mongoose.model('DayPlan', dayPlanSchema);
