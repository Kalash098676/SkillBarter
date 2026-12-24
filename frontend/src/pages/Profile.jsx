import { useEffect, useRef, useState } from 'react';
import { useBlocker, useNavigate } from 'react-router';
import AvailabilityPicker from '../components/AvailabilityPicker.jsx';
import ChipPicker from '../components/ChipPicker.jsx';
import FormField from '../components/FormField.jsx';
import Reviews from '../components/Reviews.jsx';
import SkillPicker from '../components/SkillPicker.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';

// The form works with skill ids; the server sends full skill objects.
const toForm = (user) => ({
  name: user.name,
  city: user.city,
  teaches: user.teaches.map((skill) => skill._id),
  wants: user.wants.map((skill) => skill._id),
  languages: user.languages,
  availability: user.availability,
});

// Same text for the same choices, whatever order they were clicked in.
const fingerprint = (form) =>
  JSON.stringify({
    ...form,
    teaches: form.teaches.toSorted(),
    wants: form.wants.toSorted(),
    languages: form.languages.toSorted(),
    availability: form.availability.map((slot) => slot.day * 24 + slot.hour).toSorted((a, b) => a - b),
  });

const toggled = (list, value) => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

function Section({ title, hint, error, children }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-5 sm:p-8">
      <h2 className="text-2xl">{title}</h2>
      {hint && <p className="mt-1 text-ink-soft">{hint}</p>}
      {error && <p className="mt-2 text-danger">{error}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function ProfileForm({ options }) {
  const { user, saveProfile } = useAuth();
  const navigate = useNavigate();
  const justSaved = useRef(false);
  const [form, setForm] = useState(() => toForm(user));
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', message: '' }); // idle | saving | saved | error

  const isDirty = fingerprint(form) !== fingerprint(toForm(user));
  const isSaving = status.type === 'saving';

  // Warn before losing changes: useBlocker covers links inside the app,
  // beforeunload covers closing or reloading the tab.
  const blocker = useBlocker(({ nextLocation }) => isDirty && !justSaved.current && nextLocation.pathname !== '/login');
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm('Leave without saving your changes?')) blocker.proceed();
    else blocker.reset();
  }, [blocker]);
  useEffect(() => {
    if (!isDirty) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus({ type: 'idle', message: '' });
  }
  const toggle = (field) => (value) => change(field, toggled(form[field], value));

  async function handleSubmit(event) {
    event.preventDefault();
    if (isSaving || !isDirty) return;
    setStatus({ type: 'saving', message: '' });
    setErrors({});
    try {
      const saved = await saveProfile(form);
      if (saved.teaches.length > 0 && saved.wants.length > 0) {
        justSaved.current = true; // nothing left to lose, so do not ask before leaving
        navigate('/matches', { state: { notice: 'Profile saved. Here are your matches.' } });
        return;
      }
      setForm(toForm(saved));
      const missing = saved.teaches.length === 0 ? 'teach' : 'want to learn';
      setStatus({ type: 'saved', message: `Profile saved. Add a skill you ${missing} to get matches.` });
    } catch (err) {
      setErrors(err.fields ?? {});
      setStatus({ type: 'error', message: err.message });
    }
  }

  const skillProps = { skills: options.skills, max: options.maxSkills };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* Disabled while saving, so no click is lost when the saved copy comes back. */}
      <fieldset disabled={isSaving} className="grid min-w-0 gap-5">
        <Section title="About you">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Name" autoComplete="name" value={form.name} error={errors.name} onChange={(e) => change('name', e.target.value)} />
            <FormField label="City" autoComplete="address-level2" value={form.city} error={errors.city} onChange={(e) => change('city', e.target.value)} />
          </div>
        </Section>

        {options.skills.length === 0 ? (
          <Section title="Skills">
            <EmptyState>There are no skills to choose from yet. Please check back soon.</EmptyState>
          </Section>
        ) : (
          <>
            <Section title="I can teach" hint={`${form.teaches.length} of ${options.maxSkills} chosen`} error={errors.teaches}>
              <SkillPicker {...skillProps} selected={form.teaches} blocked={form.wants} blockedReason="Already in “I want to learn”" onToggle={toggle('teaches')} color="coral" />
            </Section>
            <Section title="I want to learn" hint={`${form.wants.length} of ${options.maxSkills} chosen`} error={errors.wants}>
              <SkillPicker {...skillProps} selected={form.wants} blocked={form.teaches} blockedReason="Already in “I can teach”" onToggle={toggle('wants')} color="teal" />
            </Section>
          </>
        )}

        <Section title="Languages" hint="Choose the ones you can hold a class in." error={errors.languages}>
          <ChipPicker label="Languages" options={options.languages.map((value) => ({ value, label: value }))} selected={form.languages} onToggle={toggle('languages')} color="sun" />
        </Section>

        <Section title="When are you free?" hint="Pick a day, then the hours a class could start. Times are in IST." error={errors.availability}>
          <AvailabilityPicker slots={form.availability} onChange={(slots) => change('availability', slots)} />
        </Section>
      </fieldset>

      <div className="sticky bottom-20 z-10 lg:bottom-3 mt-5 flex items-center justify-between gap-4 rounded-full border border-line bg-white py-2 pr-2 pl-6 shadow-lg shadow-ink/10">
        <p role="status" className={`text-sm sm:text-base ${status.type === 'error' ? 'text-danger' : 'text-ink-soft'}`}>
          {status.message || (isDirty ? 'Unsaved changes' : 'No changes yet')}
        </p>
        <button type="submit" className="btn btn-primary shrink-0" disabled={!isDirty || isSaving}>
          {isSaving ? 'Saving' : 'Save profile'}
        </button>
      </div>
    </form>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const { data: options, error, reload } = useApi('/profile/options');

  if (error) return <ErrorState title="Your profile did not load" message={error} onRetry={reload} />;
  if (!options) return <Loading label="Loading your profile" />;
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Your profile</h1>
      <div className="mt-1 mb-6">
        <Reviews userId={user.id} avgRating={user.avgRating} />
      </div>
      <ProfileForm options={options} />
    </>
  );
}
