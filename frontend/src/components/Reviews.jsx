import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import { formatDay } from '../utils/time.js';

function ReviewList({ userId }) {
  const { data, error, reload } = useApi(`/users/${userId}/reviews`);
  if (error) {
    return (
      <p role="alert" className="py-2 text-danger">
        {error} <button type="button" className="link" onClick={reload}>Try again</button>
      </p>
    );
  }
  if (!data) return <p role="status" className="py-2 text-ink-soft">Loading reviews</p>;
  return (
    <ul className="my-2 grid max-w-lg gap-3 border-l-4 border-sun-soft pl-4">
      {data.reviews.map((review) => (
        <li key={review.id}>
          <p>
            <strong>{review.rating} of 5</strong> for {review.skill}
          </p>
          {review.comment && <p className="break-words">{review.comment}</p>}
          <p className="text-sm text-ink-soft">{review.reviewer}, {formatDay(review.createdAt)}</p>
        </li>
      ))}
    </ul>
  );
}

// Average rating, with the reviews behind it loaded only when opened.
export default function Reviews({ userId, avgRating }) {
  const [isOpen, setIsOpen] = useState(false);
  if (avgRating === 0) return <p className="text-sm text-ink-soft">No reviews yet</p>;
  return (
    <div className="text-sm">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex min-h-9 items-center underline decoration-line decoration-2 underline-offset-4"
      >
        Rated {avgRating.toFixed(1)} of 5, {isOpen ? 'hide' : 'read'} reviews
      </button>
      {isOpen && <ReviewList userId={userId} />}
    </div>
  );
}
