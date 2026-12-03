import mongoose from 'mongoose';

const dayPlanSchema = new mongoose.Schema({
  day: { type: Number, required: true, unique: true, min: 1, max: 30 },
  title: { type: String, required: true },
  goals: [String],
  lessonSlugs: [String],
  practiceTasks: [String],
  checklist: [String],
});

export const DayPlan = mongoose.model('DayPlan', dayPlanSchema);
