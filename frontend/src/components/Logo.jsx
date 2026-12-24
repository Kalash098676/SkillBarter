import { Link } from 'react-router';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 font-display text-xl font-semibold">
      <img src="/favicon.svg" alt="" className="size-8" />
      SkillCircle
    </Link>
  );
}
