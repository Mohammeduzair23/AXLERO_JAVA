import { useId } from 'react';

/**
 * Label, hint and error around a form control. `children` is a function that receives the props to
 * spread on the control (id, className, aria-invalid, aria-describedby) and returns the control.
 */
export default function FieldShell({ label, error, hint, children }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  const control = {
    id,
    className: `field__input${error ? ' is-invalid' : ''}`,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy,
  };

  return (
    <div className="field">
      <label htmlFor={id} className="field__label">
        {label}
      </label>
      {children(control)}
      {hint && (
        <p id={hintId} className="field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="field__error">
          {error}
        </p>
      )}
    </div>
  );
}
