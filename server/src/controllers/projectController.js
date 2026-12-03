import { z } from 'zod';
import { Module, ProjectProgress } from '../models/index.js';
import { notFound } from '../errors.js';

export const projectSchema = z.object({
  milestonesDone: z.array(z.number().int().min(0)).max(100).optional(),
  repoUrl: z.union([z.string().trim().url('Enter a full URL (https://...)').max(500), z.literal('')]).optional(),
  notes: z.string().max(20_000).optional(),
});

const shape = (mod, p) => ({
  module: { slug: mod.slug, title: mod.title },
  brief: mod.projectBrief ?? null,
  progress: {
    milestonesDone: p?.milestonesDone ?? [],
    repoUrl: p?.repoUrl ?? '',
    notes: p?.notes ?? '',
    updatedAt: p?.updatedAt ?? null,
  },
});

export async function getProject(req, res) {
  const mod = await Module.findOne({ slug: req.params.moduleSlug }).lean();
  if (!mod) throw notFound('Module');
  const p = await ProjectProgress.findOne({ userId: req.userId, moduleId: mod._id }).lean();
  res.json(shape(mod, p));
}

export async function saveProject(req, res) {
  const mod = await Module.findOne({ slug: req.params.moduleSlug }).lean();
  if (!mod) throw notFound('Module');
  const update = { ...req.body };
  if (update.milestonesDone) {
    const count = mod.projectBrief?.milestones?.length ?? 0;
    update.milestonesDone = [...new Set(update.milestonesDone)].filter((i) => i < count).sort((a, b) => a - b);
  }
  const p = await ProjectProgress.findOneAndUpdate(
    { userId: req.userId, moduleId: mod._id },
    { $set: update },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  res.json(shape(mod, p));
}
