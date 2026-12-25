import { Link } from 'react-router';

export default function Logo({ to = '/' }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold tracking-tight">
      <img src="/favicon.svg" alt="" width="28" height="28" className="size-7" />
      SkillCircle
    </Link>
  );
}
