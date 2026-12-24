import { useId, useState } from 'react';

const LABELS = { 1: 'Poor', 2: 'Not great', 3: 'Fine', 4: 'Good', 5: 'Excellent' };

export default function ReviewForm({ teacherName, onSend, busy }) {
  const name = useId();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');

  return (
    <form
      className="mt-4 grid gap-4 border-t border-line pt-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSend({ rating, comment });
      }}
    >
      <fieldset>
        <legend className="mb-2 font-semibold">How was the class with {teacherName}?</legend>
        <div className="flex flex-wrap items-center gap-2">
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="cursor-pointer">
              <input type="radio" name={name} value={value} checked={rating === value} onChange={() => setRating(value)} className="peer sr-only" />
              <span
                className={`grid size-11 place-items-center rounded-full border-2 font-display text-lg font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal ${
                  value <= rating ? 'border-sun bg-sun' : 'border-line hover:bg-mist'
                }`}
              >
                {value}
                <span className="sr-only">, {LABELS[value]}</span>
              </span>
            </label>
          ))}
          <span className="ml-1 text-ink-soft" aria-hidden="true">{LABELS[rating]}</span>
        </div>
      </fieldset>
      <label className="grid gap-1.5">
        <span className="font-semibold">Comment (optional)</span>
        <textarea rows="2" maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} className="rounded-2xl border border-line bg-white px-4 py-3" />
      </label>
      <p className="text-sm text-ink-soft">Other members can read your review and your name.</p>
      <button type="submit" className="btn btn-primary justify-self-start" disabled={busy || rating === 0}>
        {busy ? 'Sending' : 'Send review'}
      </button>
    </form>
  );
}
