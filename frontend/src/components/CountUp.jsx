import { useCountUp } from '../hooks/useCountUp.js';

// Screen readers only get the final number.
export default function CountUp({ value }) {
  const shown = useCountUp(value);
  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}
