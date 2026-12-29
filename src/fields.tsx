import { type ReactNode, useId, useState } from 'react';
import { type Item, joinItems, splitItems } from './career';
import { isDateUnderstood } from './resume';

export function Field({ label, value, onChange, type = 'text', rows, hint, error, placeholder, wide, onBlur }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  rows?: number;
  hint?: ReactNode;
  error?: string;
  placeholder?: string;
  wide?: boolean;
  onBlur?: () => void;
}) {
  const id = useId();
  const note = error ?? hint;
  const props = {
    id,
    value,
    placeholder,
    onBlur,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': note ? `${id}-note` : undefined,
    onChange: (event: { target: { value: string } }) => onChange(event.target.value),
  };
  return (
    <div className={wide || rows ? 'field wide' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {rows ? <textarea rows={rows} {...props} /> : <input type={type} {...props} />}
      {note && <p className={error ? 'hint error' : 'hint'} id={`${id}-note`}>{note}</p>}
    </div>
  );
}

/** Warns, once the field is left, about a date that the CV would not show. */
export function DateField({ value, onChange, ...props }: {
  label: string; value: string; onChange: (value: string) => void; placeholder?: string; hint?: string;
}) {
  const [checked, setChecked] = useState(value);
  const error = checked === value && !isDateUnderstood(value)
    ? 'Date non reconnue, absente du CV. Exemples : mars 2022, 03/2022, 2022.' : undefined;
  return <Field {...props} value={value} error={error} onBlur={() => setChecked(value)} onChange={onChange} />;
}

/** Edits a list as text, one item per line or separated by commas. */
export function ItemsField({ items, separator, onChange, ...props }: {
  label: string; items: Item[]; separator: '\n' | ','; onChange: (items: Item[]) => void;
  rows?: number; hint?: string; placeholder?: string; wide?: boolean;
}) {
  return (
    <Field
      {...props}
      value={joinItems(items, separator)}
      onChange={(text) => onChange(splitItems(text, separator, items))}
    />
  );
}

export function Select({ label, value, options, onChange }: {
  label: string; value: string; options: { value: string; label: string }[]; onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="select">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </div>
  );
}
