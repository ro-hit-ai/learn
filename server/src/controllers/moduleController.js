import { Module } from '../models/index.js';
import { notFound } from '../errors.js';
import { getModuleState } from '../services/unlock.js';

export async function listModules(req, res) {
  const modules = await Module.find().sort('order').lean();
  const states = await Promise.all(modules.map((m) => getModuleState(req.userId, m)));
  res.json({
    modules: states.map((s) => ({
      ...s.module,
      topicCount: s.topics.length,
      lessonCount: s.lessonCount,
      completedCount: s.completedCount,
      percent: s.percent,
    })),
  });
}

export async function getModule(req, res) {
  const mod = await Module.findOne({ slug: req.params.slug }).lean();
  if (!mod) throw notFound('Module');
  res.json(await getModuleState(req.userId, mod));
}
