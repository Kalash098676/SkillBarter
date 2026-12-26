import { useState } from 'react';
import { ApiError, api } from '../../api/client.js';
import FormField from '../../components/FormField.jsx';
import SkillIcon from '../../components/SkillIcon.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/States.jsx';
import { usePopup } from '../../context/PopupContext.jsx';
import { useApi } from '../../hooks/useApi.js';

// Adds a skill, or edits one when `skill` is given.
function SkillForm({ skill, onSave, onCancel }) {
  const [problem, setProblem] = useState({ message: '', fields: {} });
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setBusy(true);
    setProblem({ message: '', fields: {} });
    try {
      await (skill ? api.put(`/admin/skills/${skill.id}`, body) : api.post('/admin/skills', body));
      if (!skill) form.reset();
      await onSave();
    } catch (err) {
      setProblem({ message: err.message, fields: (err instanceof ApiError && err.fields) || {} });
    } finally {
      setBusy(false);
    }
  }

  const hasFieldErrors = Object.keys(problem.fields).length > 0;
  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
      <FormField label="Skill" name="name" defaultValue={skill?.name} maxLength={50} error={problem.fields.name} />
      <FormField label="Category" name="category" defaultValue={skill?.category} maxLength={50} list="skill-categories" error={problem.fields.category} />
      <div className="flex gap-3 sm:mt-[1.625rem]">
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving' : skill ? 'Save' : 'Add skill'}</button>
        {onCancel && <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>}
      </div>
      {problem.message && !hasFieldErrors && <p role="alert" className="text-danger sm:col-span-3">{problem.message}</p>}
    </form>
  );
}

export default function Skills() {
  const { data, error, reload, refresh } = useApi('/admin/skills');
  const { ask } = usePopup();
  const [editing, setEditing] = useState('');
  const [problem, setProblem] = useState({ id: '', message: '' });

  if (error) return <ErrorState title="Skills did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading skills" shape="list" />;

  async function remove(skill) {
    const isSure = await ask({ title: `Remove ${skill.name}?`, text: `It also disappears from ${skill.teachers + skill.learners} profile entries.`, yes: 'Remove skill', no: 'Keep skill' });
    if (!isSure) return;
    setProblem({ id: '', message: '' });
    try {
      await api.del(`/admin/skills/${skill.id}`);
      await refresh();
    } catch (err) {
      setProblem({ id: skill.id, message: err.message });
    }
  }

  return (
    <section className="card p-5 sm:p-6">
      <datalist id="skill-categories">
        {[...new Set(data.skills.map((skill) => skill.category))].map((name) => <option key={name} value={name} />)}
      </datalist>
      <SkillForm onSave={refresh} />

      {data.skills.length === 0 ? (
        <div className="mt-6"><EmptyState>No skills yet. Members can choose skills once you add some.</EmptyState></div>
      ) : (
        <ul className="mt-6">
          {data.skills.map((skill) => (
            <li key={skill.id} className="border-t border-line py-4">
              {editing === skill.id ? (
                <SkillForm skill={skill} onCancel={() => setEditing('')} onSave={async () => { await refresh(); setEditing(''); }} />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <SkillIcon name={skill.name} className="size-6 shrink-0 text-ink-soft" />
                  <div className="min-w-0 flex-1 basis-32">
                    <p className="font-semibold break-words">{skill.name}</p>
                    <p className="text-sm text-ink-soft">{skill.category}, {skill.teachers} can teach, {skill.learners} want to learn{skill.addedBy && `. Added by ${skill.addedBy}`}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-quiet" aria-label={`Edit ${skill.name}`} onClick={() => setEditing(skill.id)}>Edit</button>
                    <button type="button" className="btn btn-quiet text-danger" aria-label={`Remove ${skill.name}`} onClick={() => remove(skill)}>Remove</button>
                  </div>
                </div>
              )}
              {problem.id === skill.id && <p role="alert" className="mt-2 text-danger">{problem.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
