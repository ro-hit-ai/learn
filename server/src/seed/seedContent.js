import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Assessment, DayPlan, Lesson, Module, Topic } from '../models/index.js';
import { toFileList } from '../services/files.js';
import { PLAN_FILES } from '../services/tracks.js';
import { assessmentFile, lessonFile, moduleFile, planFile } from './contentSchemas.js';

const here = path.dirname(fileURLToPath(import.meta.url));
export const CONTENT_DIR = path.resolve(here, '../../../content');

async function readJson(file, schema) {
  let data;
  try {
    data = JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (err) {
    throw new Error(`${file}: invalid JSON (${err.message})`);
  }
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n');
    throw new Error(`${file}: content does not match the expected format\n${issues}`);
  }
  return result.data;
}

const exists = (p) => fs.access(p).then(() => true, () => false);
const dirs = async (p) => (await fs.readdir(p, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);

// Upserts by slug, so re-running the seed keeps ids stable and never wipes your progress.
export async function seedContent(contentDir = CONTENT_DIR, log = console.log) {
  const counts = { modules: 0, topics: 0, lessons: 0, assessments: 0, days: 0 };
  const modulesDir = path.join(contentDir, 'modules');

  for (const modDir of await dirs(modulesDir)) {
    const m = await readJson(path.join(modulesDir, modDir, 'module.json'), moduleFile);
    const { topics, ...modData } = m;
    const mod = await Module.findOneAndUpdate({ slug: m.slug }, modData, { upsert: true, returnDocument: 'after' });
    counts.modules += 1;

    for (const t of topics) {
      const topic = await Topic.findOneAndUpdate(
        { moduleId: mod._id, slug: t.slug },
        { ...t, moduleId: mod._id },
        { upsert: true, returnDocument: 'after' },
      );
      counts.topics += 1;

      const topicDir = path.join(modulesDir, modDir, t.slug);
      if (!(await exists(topicDir))) continue;
      const files = (await fs.readdir(topicDir)).filter((f) => f.endsWith('.json'));
      for (const f of files) {
        const file = path.join(topicDir, f);
        const lesson = await readJson(file, lessonFile);
        const mdPath = file.replace(/\.json$/, '.md');
        const theoryMd = (await exists(mdPath)) ? await fs.readFile(mdPath, 'utf8') : lesson.theoryMd ?? '';
        await Lesson.findOneAndUpdate(
          { slug: lesson.slug },
          {
            ...lesson,
            theoryMd,
            moduleId: mod._id,
            topicId: topic._id,
            practice: { ...lesson.practice, starterFiles: toFileList(lesson.practice.starterFiles) },
          },
          { upsert: true, returnDocument: 'after', runValidators: true },
        );
        counts.lessons += 1;
      }
    }
  }

  const assessmentsDir = path.join(contentDir, 'assessments');
  for (const f of (await fs.readdir(assessmentsDir)).filter((x) => x.endsWith('.json'))) {
    const file = path.join(assessmentsDir, f);
    const a = await readJson(file, assessmentFile);
    const [modSlug, topicSlug] = a.ref.split('/');
    const mod = await Module.findOne({ slug: modSlug });
    if (!mod) throw new Error(`${file}: module "${modSlug}" not found`);
    let refId = mod._id;
    if (a.scope === 'topic') {
      const topic = await Topic.findOne({ moduleId: mod._id, slug: topicSlug });
      if (!topic) throw new Error(`${file}: topic "${a.ref}" not found`);
      refId = topic._id;
    }
    const { ref, questions, ...rest } = a;
    await Assessment.findOneAndUpdate(
      { slug: a.slug },
      { ...rest, refId, questions: questions.map(({ id, ...q }) => ({ key: id, ...q })) },
      { upsert: true, returnDocument: 'after', runValidators: true },
    );
    counts.assessments += 1;
  }

  // Plan days from before tracks existed belong to the Web track. Then replace the old
  // "day is unique" index with "track + day is unique".
  await DayPlan.updateMany({ track: { $exists: false } }, { $set: { track: 'core' } });
  await DayPlan.syncIndexes();
  for (const { track, file } of PLAN_FILES) {
    const planPath = path.join(contentDir, 'plan', file);
    if (!(await exists(planPath))) continue;
    const days = await readJson(planPath, planFile);
    for (const d of days) {
      await DayPlan.findOneAndUpdate({ track, day: d.day }, { ...d, track }, { upsert: true });
      counts.days += 1;
    }
    // A plan that got shorter loses its extra days.
    await DayPlan.deleteMany({ track, day: { $gt: days.length } });
  }

  log(`Seeded ${counts.modules} modules, ${counts.topics} topics, ${counts.lessons} lessons, ${counts.assessments} assessments, ${counts.days} plan days`);
  return counts;
}
