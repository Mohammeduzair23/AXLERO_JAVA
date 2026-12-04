import { useState } from 'react';
import FieldShell from '../ui/FieldShell';

/** A text input. `revealable` adds a show/hide button (for passwords). */
export default function TextField({ label, error, hint, revealable = false, type = 'text', ...inputProps }) {
  const [shown, setShown] = useState(false);

  return (
    <FieldShell label={label} error={error} hint={hint}>
      {(control) => (
        <div className={`field__control${revealable ? ' field__control--revealable' : ''}`}>
          <input {...control} type={revealable && shown ? 'text' : type} {...inputProps} />
          {revealable && (
            <button
              type="button"
              className="field__reveal"
              onClick={() => setShown((value) => !value)}
              aria-pressed={shown}
              aria-label={shown ? 'Hide password' : 'Show password'}
            >
              {shown ? 'Hide' : 'Show'}
            </button>
          )}
        </div>
      )}
    </FieldShell>
  );
}