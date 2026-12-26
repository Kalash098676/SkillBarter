import { useId, useState } from 'react';
import { PlusIcon } from '@phosphor-icons/react';
import { api } from '../api/client.js';
import FormField from './FormField.jsx';

// For a skill that is not in the list. onAdd(skill) gets the new one, or the one
// that already existed under that name, and returns what to tell the member.
// It stands inside the profile form, so it is not a form of its own.
export default function AddSkill({ categories, onAdd }) {
  const id = useId();
  const [isOpen, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [errors, setErrors] = useState({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  async function add() {
    if (busy) return;
    const missing = { ...(!name.trim() && { name: 'Enter the name of the skill' }), ...(!category && { category: 'Choose a category' }) };
    setErrors(missing);
    setNote('');
    if (Object.keys(missing).length > 0) return;
    setBusy(true);
    try {
      const { skill } = await api.post('/profile/skills', { name, category });
      setNote(onAdd(skill));
      setName('');
    } catch (err) {
      const fields = err.fields ?? {};
      setErrors(Object.keys(fields).length > 0 ? fields : { form: err.message });
    } finally {
      setBusy(false);
    }
  }

  if (!isOpen) {
    return (
      <button type="button" className="add-skill" onClick={() => setOpen(true)}>
        <PlusIcon weight="bold" className="size-5 shrink-0" aria-hidden="true" />
        <span>Not in the list? <strong className="font-semibold">Add your own skill</strong></span>
      </button>
    );
  }
  return (
    <div className="rise rounded-xl bg-(--tone-soft) p-4" onKeyDown={(event) => {
      if (event.key !== 'Enter' || event.target.tagName !== 'INPUT') return;
      event.preventDefault(); // Enter would save the whole profile
      add();
    }}>
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-start">
        <FormField label="New skill" value={name} maxLength={30} autoComplete="off" placeholder="For example Pottery" error={errors.name} onChange={(event) => setName(event.target.value)} />
        <div>
          <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">Category</label>
          <select id={id} className="input w-full" value={category} aria-invalid={Boolean(errors.category)} onChange={(event) => setCategory(event.target.value)}>
            <option value="">Choose one</option>
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
          {errors.category && <p className="mt-1.5 text-sm text-danger">{errors.category}</p>}
        </div>
        <button type="button" className="btn btn-primary sm:mt-[1.625rem]" onClick={add} disabled={busy}>{busy ? 'Adding' : 'Add skill'}</button>
      </div>
      <p className="mt-2 text-sm text-ink-soft">Every member can see and choose it from then on.</p>
      {errors.form && <p role="alert" className="mt-2 text-danger">{errors.form}</p>}
      <p role="status" className="mt-2 font-semibold empty:hidden">{note}</p>
    </div>
  );
}
