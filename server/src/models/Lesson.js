import mongoose from 'mongoose';

// Files are stored as [{ path, code }] because Mongo keys cannot safely contain dots
// ("/App.js"). The API converts them to { path: code } objects.
const fileSchema = new mongoose.Schema({ path: String, code: String }, { _id: false });
const testSchema = new mongoose.Schema({ name: String, code: String }, { _id: false });

const lessonSchema = new mongoose.Schema({
  moduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Module', required: true },
  topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', required: true },
  slug: { type: String, required: true, unique: true },
  order: { type: Number, required: true },
  title: { type: String, required: true },
  estMinutes: Number,
  objectives: [String],
  theoryMd: String,
  examples: [{ _id: false, title: String, language: String, code: String, explanation: String }],
  practice: {
    mode: { type: String, enum: ['sandpack', 'js-worker', 'py-worker', 'local-lab'], required: true },
    prompt: String,
    starterFiles: [fileSchema],
    tests: [testSchema],
    // py + args: a Python command preset (see client/src/lib/shell.js), shown per shell and per pip/uv.
    steps: [{ _id: false, text: String, command: String, powershell: String, cmd: String, py: String, args: String }],
    dependencies: mongoose.Schema.Types.Mixed, // sandpack only: { packageName: version }
  },
  assignment: {
    type: { type: String, enum: ['code', 'written', 'mcq'], required: true },
    question: String,
    options: [String], // mcq only
    answer: mongoose.Schema.Types.Mixed, // mcq: option index. Hidden until submitted.
    starterCode: String, // code only
    tests: [testSchema], // code only (js)
    rubric: String,
    hints: [String],
    solutionMd: String, // hidden until submitted
  },
  tags: [String],
  canReviewLater: Boolean, // less important: shown as a badge, changes nothing else
  teacherTip: String, // optional, shown by the study buddy
  nextStep: String, // optional
  resources: [{ _id: false, title: String, url: String }],
});
lessonSchema.index({ topicId: 1, order: 1 });
lessonSchema.index({ tags: 1 });

export const Lesson = mongoose.model('Lesson', lessonSchema);
