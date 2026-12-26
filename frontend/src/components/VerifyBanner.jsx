import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

// One quiet line for members who left the code for later.
export default function VerifyBanner() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (user.emailVerified) return null;
  return (
    <p className="mb-4 flex items-center gap-2 text-sm">
      <EnvelopeSimpleIcon weight="fill" className="size-5 shrink-0 text-(--tone)" aria-hidden="true" />
      <span>Your email is not confirmed yet. <Link to="/verify-email" state={{ from: pathname }} className="link inline-block py-1">Enter the code</Link></span>
    </p>
  );
}
