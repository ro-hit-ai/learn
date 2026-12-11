import { z } from 'zod';

// These schemas describe the files in /content. If a file is wrong, the seed
// stops and tells you exactly which file and field is the problem.

const test = z.object({ name: z.string(), code: z.string() });

// The Python command presets a Local Lab step can name (kept in step with client/src/lib/shell.js).
export const PY_PRESETS = ['version', 'project-init', 'venv-create', 'venv-activate', 'deactivate', 'install', 'install-requirements', 'freeze', 'run', 'test', 'env'];

export const moduleFile = z.object({
  slug: z.string(),
  title: z.string(),
  order: z.number(),
  summary: z.string().optional(),
  estimatedHours: z.number().optional(),
  track: z.enum(['ai', 'core', 'senior']).default('core'),
  projectBrief: z
    .object({ title: z.string(), description: z.string(), milestones: z.array(z.string()) })
    .optional(),
  topics: z.array(
    z.object({ slug: z.string(), title: z.string(), order: z.number(), summary: z.string().optional() }),
  ),
});

export const lessonFile = z
  .object({
    slug: z.string(),
    order: z.number(),
    title: z.string(),
    estMinutes: z.number().optional(),
    objectives: z.array(z.string()).default([]),
    theoryMd: z.string().optional(),
    examples: z
      .array(z.object({ title: z.string(), language: z.string(), code: z.string(), explanation: z.string().optional() }))
      .default([]),
    practice: z.object({
      // py-worker: Python in the browser (Pyodide). Tests are plain `assert` lines, like pytest.
      mode: z.enum(['sandpack', 'js-worker', 'py-worker', 'local-lab']),
      prompt: z.string(),
      starterFiles: z.record(z.string(), z.string()).default({}),
      tests: z.array(test).default([]),
      steps: z.array(z.object({
        text: z.string(),
        command: z.string().optional(), // bash
        powershell: z.string().optional(), // only where it differs from bash
        cmd: z.string().optional(),
        // Python preset instead of commands, e.g. { "py": "install", "args": "httpx" }. See client/src/lib/shell.js.
        py: z.enum(PY_PRESETS).optional(),
        args: z.string().optional(),
      })).default([]),
      // sandpack only: extra npm packages for the in-browser sandbox, e.g. { "three": "0.180.0" }
      dependencies: z.record(z.string(), z.string()).optional(),
    }),
    assignment: z.object({
      type: z.enum(['code', 'written', 'mcq']),
      question: z.string(),
      options: z.array(z.string()).optional(),
      answer: z.any().optional(),
      starterCode: z.string().optional(),
      tests: z.array(test).optional(),
      rubric: z.string().optional(),
      hints: z.array(z.string()).default([]),
      solutionMd: z.string().optional(),
    }),
    tags: z.array(z.string()).default([]),
    // A label only. Defaults to false so that removing it from a file clears it on the next seed.
    canReviewLater: z.boolean().default(false),
    // Optional, shown by the study buddy: a short tip and what to do after this lesson.
    teacherTip: z.string().max(200).optional(),
    nextStep: z.string().max(200).optional(),
    resources: z.array(z.object({ title: z.string(), url: z.string() })).default([]),
  })
  .refine((l) => l.assignment.type !== 'mcq' || (l.assignment.options?.length && typeof l.assignment.answer === 'number'), {
    message: 'mcq assignments need options and a numeric answer',
  });

const question = z.discriminatedUnion('type', [
  z.object({ type: z.literal('mcq'), answer: z.number(), options: z.array(z.string()).min(2) }),
  z.object({ type: z.literal('multi'), answer: z.array(z.number()), options: z.array(z.string()).min(2) }),
  z.object({ type: z.literal('predict-output'), answer: z.string() }),
  z.object({ type: z.literal('short'), answer: z.union([z.string(), z.array(z.string())]) }),
]);

export const assessmentFile = z.object({
  slug: z.string(),
  title: z.string(),
  scope: z.enum(['topic', 'module']),
  ref: z.string(), // "module" or "module/topic"
  passMark: z.number().min(0).max(100),
  timeLimitMin: z.number().optional(),
  questions: z
    .array(
      z
        .object({
          id: z.string(),
          type: z.string(),
          prompt: z.string(),
          code: z.string().optional(),
          options: z.array(z.string()).optional(),
          answer: z.any(),
          explanation: z.string().optional(),
          tag: z.string().optional(),
        })
        .superRefine((q, ctx) => {
          const r = question.safeParse(q);
          if (!r.success) r.error.issues.forEach((i) => ctx.addIssue({ code: "custom", message: i.message, path: i.path }));
        }),
    )
    .min(1),
});

// One track's day plan. Days must run 1, 2, 3... with no gaps.
export const MAX_PLAN_DAYS = 120;
export const planFile = z
  .array(
    z.object({
      day: z.number().int().min(1).max(MAX_PLAN_DAYS),
      title: z.string(),
      goals: z.array(z.string()).default([]),
      lessonSlugs: z.array(z.string()).default([]),
      practiceTasks: z.array(z.string()).default([]),
      checklist: z.array(z.string()).default([]),
    }),
  )
  .min(1)
  .refine((days) => days.every((d, i) => d.day === i + 1), { message: 'days must be numbered 1, 2, 3... in order' });
