import { useState } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { formatDay, formatTime } from '../utils/time.js';
import ChipPicker from './ChipPicker.jsx';
import FormField from './FormField.jsx';
import { EmptyState, ErrorState, Loading } from './States.jsx';

export default function BookingForm({ swapId, teacherName, onBooked }) {
  const { data, error, reload, refresh } = useApi(`/swaps/${swapId}/slots`);
  const [day, setDay] = useState('');
  const [start, setStart] = useState('');
  const [meetLink, setMeetLink] = useState('');
  const [problem, setProblem] = useState({ message: '', fields: {} });
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorState title="Free times did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading free times" />;
  if (data.slots.length === 0) {
    return <EmptyState>{teacherName} has no free hours in the next two weeks. Ask them to update their profile.</EmptyState>;
  }

  const slotsByDay = new Map();
  for (const slot of data.slots) {
    const label = formatDay(slot.start);
    slotsByDay.set(label, [...(slotsByDay.get(label) ?? []), slot]);
  }
  const days = [...slotsByDay.keys()];
  const openDay = slotsByDay.has(day) ? day : days[0];

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    if (!start) {
      setProblem({ message: '', fields: { startTime: 'Choose a time' } });
      return;
    }
    setBusy(true);
    setProblem({ message: '', fields: {} });
    try {
      await api.post('/sessions', { swap: swapId, startTime: start, meetLink });
      await onBooked();
    } catch (err) {
      setProblem({ message: err.message, fields: err.fields ?? {} });
      if (err.fields?.startTime) {
        setStart('');
        await refresh().catch(() => {}); // someone took this time, so show what is left
      }
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-5">
      <div>
        <h4 className="mb-2 font-semibold">Date</h4>
        <ChipPicker label="Date" options={days.map((value) => ({ value, label: value }))} selected={[openDay]} onToggle={(value) => { setDay(value); setStart(''); }} color="teal" />
      </div>
      <div>
        <h4 className="mb-2 font-semibold">Start time (IST)</h4>
        <ChipPicker
          label="Start time"
          options={slotsByDay.get(openDay).map((slot) => ({
            value: slot.start,
            label: `${formatTime(slot.start)}${slot.bothFree ? ', fits you both' : ''}`,
          }))}
          selected={[start]}
          onToggle={setStart}
          color="teal"
        />
        {problem.fields.startTime && <p className="mt-2 text-sm text-danger">{problem.fields.startTime}</p>}
      </div>
      <a href="https://meet.google.com/new" target="_blank" rel="noreferrer" className="btn btn-quiet justify-self-start">Create a Meet link</a>
      <FormField
        label="Google Meet link"
        inputMode="url"
        placeholder="meet.google.com/abc-defg-hij"
        value={meetLink}
        error={problem.fields.meetLink}
        hint="Your meeting opens in a new tab. Copy its link, close the tab and paste the link here."
        onChange={(event) => setMeetLink(event.target.value)}
      />
      {problem.message && <p role="alert" className="text-danger">{problem.message}</p>}
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Booking' : 'Book for 1 credit'}</button>
        <p className="mt-2 text-sm text-ink-soft">The credit is held now. {teacherName} gets it when you mark the class complete.</p>
      </div>
    </form>
  );
}
