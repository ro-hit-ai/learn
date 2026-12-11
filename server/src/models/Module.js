import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  order: { type: Number, required: true },
  summary: String,
  estimatedHours: Number,
  // 'ai' = AI Engineer track, 'core' = Web (MERN) 30-day track, 'senior' = Senior Web track.
  track: { type: String, enum: ['ai', 'core', 'senior'], default: 'core' },
  projectBrief: {
    title: String,
    description: String,
    milestones: [String],
  },
});

export const Module = mongoose.model('Module', moduleSchema);
