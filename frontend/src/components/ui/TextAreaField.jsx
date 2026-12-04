import FieldShell from './FieldShell';

export default function TextAreaField({ label, error, hint, ...textareaProps }) {
  return (
    <FieldShell label={label} error={error} hint={hint}>
      {(control) => <textarea {...control} className={`${control.className} field__textarea`} {...textareaProps} />}
    </FieldShell>
  );
}