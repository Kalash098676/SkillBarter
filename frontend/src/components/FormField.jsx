import { useId, useState } from 'react';
import { EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';

// A label, an input and a hint or an error. A password can be made visible.
export default function FormField({ label, error, hint, type = 'text', ...inputProps }) {
  const id = useId();
  const [isShown, setShown] = useState(false);
  const note = error || hint;
  const isPassword = type === 'password';
  const Icon = isShown ? EyeSlashIcon : EyeIcon;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && isShown ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`input w-full ${error ? 'border-danger' : ''} ${isPassword ? 'pr-12' : ''}`}
          {...(isPassword && { autoCapitalize: 'none', spellCheck: false })}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={isShown ? 'Hide password' : 'Show password'}
            aria-controls={id}
            onClick={() => setShown(!isShown)}
            className="absolute top-0 right-0 grid size-11 place-items-center rounded-lg text-ink-soft transition-colors hover:text-ink"
          >
            <Icon key={isShown} className="badge-in size-5" aria-hidden="true" />
          </button>
        )}
      </div>
      {note && (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? 'text-danger' : 'text-ink-soft'}`}>
          {note}
        </p>
      )}
    </div>
  );
}
