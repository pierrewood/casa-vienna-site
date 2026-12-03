interface Props {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Stepper({ label, hint, value, min, max, onChange }: Props) {
  return (
    <div className="stepper">
      <div>
        <div className="stepper__label">{label}</div>
        {hint && <div className="stepper__hint">{hint}</div>}
      </div>
      <div className="stepper__controls">
        <button
          type="button"
          className="icon-btn icon-btn--round"
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          aria-label={`Diminuisci ${label}`}
        >
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button
          type="button"
          className="icon-btn icon-btn--round"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={`Aumenta ${label}`}
        >
          +
        </button>
      </div>
    </div>
  );
}
