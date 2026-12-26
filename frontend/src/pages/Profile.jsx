import { BookOpenIcon, ClockIcon, GraduationCapIcon, IdentificationCardIcon, TranslateIcon, UserIcon } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useBlocker, useLocation, useNavigate } from 'react-router';
import AvailabilityPicker from '../components/AvailabilityPicker.jsx';
import ChipPicker from '../components/ChipPicker.jsx';
import DeleteAccount from '../components/DeleteAccount.jsx';
import FormField from '../components/FormField.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ProfileCard from '../components/ProfileCard.jsx';
import Reviews from '../components/Reviews.jsx';
import SetupSteps from '../components/SetupSteps.jsx';
import SkillPicker from '../components/SkillPicker.jsx';
import VoiceProfile from '../components/VoiceProfile.jsx';
import { EmptyState, ErrorState, Loading } from '../components/States.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePopup } from '../context/PopupContext.jsx';
import { useApi } from '../hooks/useApi.js';
import { forgetMyCircle, readMyCircle } from '../utils/myCircle.js';

// The form works with skill ids; the server sends full skill objects.
const toForm = (user) => ({
  name: user.name,
  city: user.city,
  teaches: user.teaches.map((skill) => skill._id),
  wants: user.wants.map((skill) => skill._id),
  languages: user.languages,
  availability: user.availability,
});

// A new member finds the two skills from the landing page already chosen.
function withMyCircle(form, skills) {
  const circle = readMyCircle();
  if (!circle || form.teaches.length > 0 || form.wants.length > 0) return form;
  const idsOf = (name) => skills.filter((skill) => skill.name === name).map((skill) => skill._id);
  return { ...form, teaches: idsOf(circle.teach), wants: idsOf(circle.want) };
}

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

const NOTHING_NEW = { teaches: [], wants: [], languages: [], availability: [] };

// Adds what was heard to the form. Nothing that was chosen is ever removed.
function addHeard(form, heard, options) {
  const next = { ...form };
  const fresh = { ...NOTHING_NEW };
  const skipped = [];
  const names = { teaches: [], wants: [] };
  for (const [field, other] of [['teaches', 'wants'], ['wants', 'teaches']]) {
    for (const name of heard[field]) {
      const id = options.skills.find((skill) => skill.name === name)?._id;
      if (!id) skipped.push(`${name} is not in the list of skills.`);
      else if (next[other].includes(id)) skipped.push(`${name} is already chosen in the other list.`);
      else if (!next[field].includes(id) && next[field].length >= options.maxSkills) skipped.push(`${name} does not fit: you can choose up to ${options.maxSkills} skills.`);
      else if (!next[field].includes(id)) {
        next[field] = [...next[field], id];
        fresh[field] = [...fresh[field], id];
        names[field].push(name);
      }
    }
  }
  fresh.languages = heard.languages.filter((name) => options.languages.includes(name) && !form.languages.includes(name));
  next.languages = [...form.languages, ...fresh.languages];
  fresh.availability = heard.slots.filter((slot) => !form.availability.some((old) => old.day === slot.day && old.hour === slot.hour));
  next.availability = [...form.availability, ...fresh.availability];
  return { next, fresh, answer: { added: { ...names, languages: fresh.languages, slots: fresh.availability }, skipped } };
}

// The steps of a new profile, with the fields that each of them fills in.
const STEPS = [
  { title: 'About you', fields: ['name', 'city'] },
  { title: 'I can teach', fields: ['teaches'] },
  { title: 'I want to learn', fields: ['wants'] },
  { title: 'Languages and free time', fields: ['languages', 'availability'] },
];

function Section({ title, icon: Icon, tone, hint, error, children }) {
  return (
    <section className={`tone-${tone} card accent-line p-5 [--accent:var(--tone)] sm:p-6`}>
      <div className="flex items-center gap-4">
        <span className="stat-icon shrink-0"><Icon weight="fill" className="size-6" aria-hidden="true" /></span>
        <div className="min-w-0">
          <h2 tabIndex={-1} className="text-xl outline-none">{title}</h2>
          {hint && <p className="text-ink-soft">{hint}</p>}
        </div>
      </div>
      {error && <p className="mt-2 text-danger">{error}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

// onClose: back to the finished profile. Undefined while it is not finished:
// then the form comes in steps, and is still saved as one.
function ProfileForm({ options: given, onClose }) {
  const isSetup = !onClose;
  const [step, setStep] = useState(0);
  const [from, setFrom] = useState(''); // the side the open step comes in from
  const formRef = useRef(null);
  const { user, saveProfile } = useAuth();
  const navigate = useNavigate();
  const { ask } = usePopup();
  const justSaved = useRef(false);
  const [added, setAdded] = useState([]); // skills this member just added to the list
  const options = { ...given, skills: [...given.skills, ...added] };
  const [form, setForm] = useState(() => withMyCircle(toForm(user), options.skills));
  const [start, setStart] = useState(form); // the form before anything was changed by hand
  const [voice, setVoice] = useState({ count: 0, fresh: NOTHING_NEW, before: null }); // what the voice input chose
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', message: '' }); // idle | saving | saved | error

  const isDirty = fingerprint(form) !== fingerprint(toForm(user));
  const isPrefilled = fingerprint(start) !== fingerprint(toForm(user));
  // Skills that were filled in for the member can be left without a warning.
  const hasEdits = isDirty && fingerprint(form) !== fingerprint(start);
  const isSaving = status.type === 'saving';

  // Warn before losing changes: useBlocker covers links inside the app,
  // beforeunload covers closing or reloading the tab.
  const blocker = useBlocker(({ nextLocation }) => hasEdits && !justSaved.current && nextLocation.pathname !== '/login');
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    // The timer is cancelled if this effect runs again, so only one question opens.
    const timer = setTimeout(async () => {
      const isSure = await ask({ title: 'Leave without saving?', text: 'Your changes on this page will be lost.', yes: 'Leave page', no: 'Stay here' });
      if (isSure) blocker.proceed();
      else blocker.reset();
    });
    return () => clearTimeout(timer);
  }, [blocker, ask]);
  useEffect(() => {
    if (!hasEdits) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasEdits]);

  function change(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setVoice((old) => ({ ...old, before: null })); // undoing would lose this change
    setErrors((current) => ({ ...current, [field]: undefined }));
    setStatus({ type: 'idle', message: '' });
  }
  function handleHeard(heard) {
    const { next, fresh, answer } = addHeard(form, heard, options);
    if (fingerprint(next) !== fingerprint(form)) {
      setVoice((old) => ({ count: old.count + 1, fresh, before: form }));
      setForm(next);
      setErrors({});
      setStatus({ type: 'idle', message: '' });
    }
    return answer;
  }
  function undoVoice() {
    setForm(voice.before);
    setVoice((old) => ({ count: old.count + 1, fresh: NOTHING_NEW, before: null }));
  }
  const shows = (i) => !isSetup || step === i;
  const isLastStep = !isSetup || step === STEPS.length - 1;
  function openStep(next) {
    setFrom(next > step ? 'is-next' : next < step ? 'is-back' : from);
    setStep(next);
    // Keyboards and screen readers go on at the new step.
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ block: 'start' });
      formRef.current?.querySelector('[data-step] h2')?.focus({ preventScroll: true });
    });
  }
  // The second half of a double click on "Next" must not skip a step or save.
  const onlyOnce = (event) => { if (isSetup && event.detail > 1) event.preventDefault(); };
  const toggle = (field) => (value) => change(field, toggled(form[field], value));

  const addToList = (skill) => {
    if (options.skills.every(({ _id }) => _id !== skill._id)) setAdded((old) => [...old, skill]);
  };
  async function close() {
    if (hasEdits && !(await ask({ title: 'Stop without saving?', text: 'Your changes on this page will be lost.', yes: 'Discard changes', no: 'Keep editing' }))) return;
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isLastStep) return openStep(step + 1);
    if (isSaving || !isDirty) return;
    setStatus({ type: 'saving', message: '' });
    setErrors({});
    try {
      const saved = await saveProfile(form);
      forgetMyCircle();
      if (saved.teaches.length > 0 && saved.wants.length > 0) {
        justSaved.current = true; // nothing left to lose, so do not ask before leaving
        navigate('/matches', { state: { saved: true } });
        return;
      }
      setForm(toForm(saved));
      setStart(toForm(saved));
      setVoice((old) => ({ count: old.count, fresh: NOTHING_NEW, before: null }));
      const missing = saved.teaches.length === 0 ? 'teach' : 'want to learn';
      if (isSetup) openStep(saved.teaches.length === 0 ? 1 : 2);
      setStatus({ type: 'saved', message: `Profile saved. Add a skill you ${missing} to get matches.` });
    } catch (err) {
      const fields = err.fields ?? {};
      setErrors(fields);
      const wrong = STEPS.findIndex((one) => one.fields.some((name) => fields[name]));
      if (isSetup && wrong !== -1 && wrong !== step) openStep(wrong);
      setStatus({ type: 'error', message: err.message });
    }
  }

  const voiceInput = <VoiceProfile onHeard={handleHeard} onUndo={undoVoice} canUndo={Boolean(voice.before)} isSetup={isSetup} />;
  const skillProps = { skills: options.skills, categories: options.categories, max: options.maxSkills, onNew: addToList };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="scroll-mt-20">
      {/* Disabled while saving, so no click is lost when the saved copy comes back. */}
      <fieldset disabled={isSaving} className="grid min-w-0 gap-4">
        {isSetup && <SetupSteps steps={STEPS.map(({ title, fields }) => ({ title, isDone: fields.every((name) => form[name].length > 0) }))} current={step} onOpen={openStep} />}
        {isPrefilled && (
          <p className="rounded-lg bg-brand-soft px-4 py-3">
            Your two skills from the front page are already chosen{isSetup ? '' : ' below'}. Add when you are free, then save.
          </p>
        )}
        {!isSetup && voiceInput}
        <div data-step className={`step-parts contents ${from}`}>
        {shows(0) && <Section title="About you" icon={IdentificationCardIcon} tone="brand">
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField label="Name" autoComplete="name" value={form.name} error={errors.name} onChange={(e) => change('name', e.target.value)} />
            <FormField label="City" autoComplete="address-level2" value={form.city} error={errors.city} onChange={(e) => change('city', e.target.value)} />
          </div>
        </Section>}

        {options.skills.length === 0 ? (shows(1) || shows(2)) && (
          <Section title="Skills" icon={GraduationCapIcon} tone="coral">
            <EmptyState>There are no skills to choose from yet. Please check back soon.</EmptyState>
          </Section>
        ) : (
          <>
            {shows(1) && <Section title="I can teach" icon={GraduationCapIcon} tone="coral" hint={`${form.teaches.length} of ${options.maxSkills} chosen`} error={errors.teaches}>
              <SkillPicker {...skillProps} selected={form.teaches} blocked={form.wants} blockedReason="Already in “I want to learn”" fresh={voice.fresh.teaches} onToggle={toggle('teaches')} color="coral" />
            </Section>}
            {shows(2) && <Section title="I want to learn" icon={BookOpenIcon} tone="teal" hint={`${form.wants.length} of ${options.maxSkills} chosen`} error={errors.wants}>
              <SkillPicker {...skillProps} selected={form.wants} blocked={form.teaches} blockedReason="Already in “I can teach”" fresh={voice.fresh.wants} onToggle={toggle('wants')} color="teal" />
            </Section>}
          </>
        )}

        {shows(3) && <Section title="Languages" icon={TranslateIcon} tone="sun" hint="Choose the ones you can hold a class in." error={errors.languages}>
          <ChipPicker label="Languages" options={options.languages.map((value) => ({ value, label: value }))} selected={form.languages} fresh={voice.fresh.languages} onToggle={toggle('languages')} />
        </Section>}

        {shows(3) && <Section title="When are you free?" icon={ClockIcon} tone="fitness" hint="Pick a day, then the hours a class could start. Times are in IST." error={errors.availability}>
          <AvailabilityPicker key={voice.count} fresh={voice.fresh.availability} slots={form.availability} onChange={(slots) => change('availability', slots)} />
        </Section>}
        </div>
        {/* Below the step, so that a phone shows the step itself first. */}
        {isSetup && voiceInput}
      </fieldset>

      <div className="sticky bottom-20 z-10 lg:bottom-3 mt-4 flex items-center justify-between gap-4 rounded-xl border border-line bg-white py-2 pr-2 pl-4 shadow-float">
        <p role="status" className={`text-sm sm:text-base ${status.type === 'error' ? 'text-danger' : 'text-ink-soft'}`}>
          {status.message || (isDirty ? 'Unsaved changes' : 'No changes yet')}
        </p>
        <div className="flex shrink-0 gap-2">
          {onClose && <button type="button" className="btn btn-quiet" onClick={close} disabled={isSaving}>Cancel</button>}
          {isSetup && step > 0 && <button type="button" className="btn btn-quiet" onClick={() => openStep(step - 1)} disabled={isSaving}>Back</button>}
          {isLastStep
            ? <button key="save" type="submit" onClick={onlyOnce} className="btn btn-primary" disabled={!isDirty || isSaving}>{isSaving ? 'Saving' : 'Save profile'}</button>
            : <button key="next" type="submit" onClick={onlyOnce} className="btn btn-primary">Next</button>}
        </div>
      </div>
    </form>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const { data: options, error, reload } = useApi('/profile/options');
  const isFinished = [user.teaches, user.wants, user.languages, user.availability].every((list) => list.length > 0);
  const [isEditing, setEditing] = useState(Boolean(useLocation().state?.edit));
  // An unfinished profile stays a form until the member leaves the page.
  const [startedUnfinished] = useState(!isFinished);
  const isForm = isEditing || startedUnfinished;
  const show = (next) => { setEditing(next); window.scrollTo(0, 0); };

  const header = <PageHeader title="Your profile" icon={UserIcon} tone="brand"><Reviews userId={user.id} avgRating={user.avgRating} /></PageHeader>;
  if (isForm && error) return <>{header}<ErrorState title="Your profile did not load" message={error} onRetry={reload} /></>;
  if (isForm && !options) return <>{header}<Loading label="Loading your profile" /></>;
  return (
    <>
      {header}
      {isForm
        ? <ProfileForm options={options} onClose={startedUnfinished ? undefined : () => show(false)} />
        : <ProfileCard user={user} onEdit={() => show(true)} />}
      {user.role !== 'admin' && <DeleteAccount />}
    </>
  );
}
