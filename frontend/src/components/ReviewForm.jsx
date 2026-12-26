import { useId, useState } from 'react';
import { StarIcon } from '@phosphor-icons/react';

const LABELS = { 1: 'Poor', 2: 'Not great', 3: 'Fine', 4: 'Good', 5: 'Excellent' };

export default function ReviewForm({ teacherName, onSend, busy }) {
  const name = useId();
  const [rating, setRating] = useState(0);
  const [pointed, setPointed] = useState(0); // the star under the mouse
  const [comment, setComment] = useState('');

  return (
    <form
      className="mt-4 grid gap-4 rounded-lg bg-mist p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSend({ rating, comment });
      }}
    >
      <fieldset>
        <legend className="mb-2 font-semibold">How was the class with {teacherName}?</legend>
        <div className="-ml-2 flex flex-wrap items-center" onPointerLeave={() => setPointed(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <label key={value} className="cursor-pointer" onPointerEnter={(event) => event.pointerType === 'mouse' && setPointed(value)}>
              <input type="radio" name={name} value={value} checked={rating === value} onChange={() => setRating(value)} className="peer sr-only" />
              <span
                className={`grid size-11 place-items-center rounded-lg peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-brand ${value <= (pointed || rating) ? 'text-sun' : 'text-field'}`}
              >
                <StarIcon key={value <= rating ? `on-${rating}` : 'off'} style={{ '--delay': `${value * 45}ms` }} weight={value <= (pointed || rating) ? 'fill' : 'regular'} className={`size-8 ${value <= rating ? 'star-in' : ''}`} aria-hidden="true" />
                <span className="sr-only">{value} {value === 1 ? 'star' : 'stars'}, {LABELS[value]}</span>
              </span>
            </label>
          ))}
          <span className="ml-2 font-semibold" aria-hidden="true">{LABELS[pointed || rating]}</span>
        </div>
      </fieldset>
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold">Comment (optional)</span>
        <textarea rows="2" maxLength={500} value={comment} onChange={(event) => setComment(event.target.value)} className="input py-2.5" />
      </label>
      <p className="text-sm text-ink-soft">Other members can read your review and your name.</p>
      <button type="submit" className="btn btn-primary justify-self-start" disabled={busy || rating === 0}>
        {busy ? 'Sending' : 'Send review'}
      </button>
    </form>
  );
}
