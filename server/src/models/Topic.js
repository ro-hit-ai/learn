import mongoose from 'mongoose';

const topicSchema = new mongoose.Schema({
  moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true },
  slug: { type: String, required: true },
  title: { type: String, required: true },
  order: { type: Number, required: true },
  summary: String,
});
topicSchema.index({ moduleId: 1, slug: 1 }, { unique: true });

export const Topic = mongoose.model('Topic', topicSchema);
