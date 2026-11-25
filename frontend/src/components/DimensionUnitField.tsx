const defaultUnits = ['mm', 'pulg'] as const;

export function DimensionUnitField({
  label,
  value,
  onChange,
  onFocus,
  invalid,
  describedBy,
  units = defaultUnits,
}: {
  label: string;
  invalid?: boolean;
  describedBy?: string;
  value: string;
  onChange: (value: string) => void;
  onFocus: () => void;
  units?: readonly string[];
}) {
  const selected = units.includes(value) ? value : units[0];
  return (
    <div className="dimension-unit-choice">
      <select
        aria-label={label}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        value={selected}
        onFocus={onFocus}
        onChange={(event) => onChange(event.target.value)}
      >
        {units.map((unit) => (
          <option key={unit} value={unit}>
            {unit}
          </option>
        ))}
      </select>
    </div>
  );
}
