import { useI18n } from '../lib/i18n';

interface Props {
  label: string;
  hint?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

export function Stepper({ label, hint, value, min, max, onChange }: Props) {
  const { t } = useI18n();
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
          aria-label={t.stepper.decrease(label)}
        >
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button
          type="button"
          className="icon-btn icon-btn--round"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          aria-label={t.stepper.increase(label)}
        >
          +
        </button>
      </div>
    </div>
  );
}
