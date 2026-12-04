import FieldShell from './FieldShell';

/** A dropdown. `options` is [{ value, label }]. */
export default function SelectField({ label, error, hint, options, ...selectProps }) {
  return (
    <FieldShell label={label} error={error} hint={hint}>
      {(control) => (
        <select {...control} className={`${control.className} field__select`} {...selectProps}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}