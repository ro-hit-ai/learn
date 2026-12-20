import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { endpoints } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorState, Loading } from '../components/PageState.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function ProjectPage() {
  const { slug } = useParams();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useApi(() => endpoints.project(slug), [slug]);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm({ repoUrl: data.progress.repoUrl, notes: data.progress.notes });
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data.brief?.title) return <EmptyState title="No project for this module yet" />;

  async function save(patch) {
    setSaving(true);
    try {
      setData(await endpoints.saveProject(slug, patch));
      return true;
    } catch (err) {
      toast(err.message, 'error');
      return false;
    } finally {
      setSaving(false);
    }
  }

  const done = data.progress.milestonesDone;
  const toggle = (i) => save({ milestonesDone: done.includes(i) ? done.filter((x) => x !== i) : [...done, i] });
  const total = data.brief.milestones.length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <p className="text-sm muted"><Link className="hover:underline" to={`/modules/${slug}`}>{data.module.title}</Link> / Project</p>
        <h1 className="text-2xl font-bold">{data.brief.title}</h1>
        <p className="mt-1">{data.brief.description}</p>
      </div>

      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Milestones</h2>
          <span className="text-sm muted">{done.length}/{total}</span>
        </div>
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(done.length / total) * 100}%` }} />
        </div>
        <ul className="space-y-2">
          {data.brief.milestones.map((m, i) => (
            <li key={m}>
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5" checked={done.includes(i)} disabled={saving} onChange={() => toggle(i)} />
                <span className={done.includes(i) ? 'line-through muted' : ''}>{m}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {form && (
        <form className="card space-y-4 p-5" onSubmit={async (e) => {
          e.preventDefault();
          if (await save(form)) toast('Project saved', 'success');
        }}>
          <label className="block">
            <span className="label">Repository link</span>
            <input className="input" type="url" placeholder="https://github.com/you/project" value={form.repoUrl}
              onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} />
          </label>
          <label className="block">
            <span className="label">What I learned</span>
            <textarea className="input" rows={8} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="What was hard? What would you do differently? What can you now explain?" />
          </label>
          <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        </form>
      )}
    </div>
  );
}
