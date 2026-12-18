import { useMemo, useState } from 'react';
import { addDays, fromIso, monthGrid } from '../lib/dates';
import { monthTitle } from '../lib/format';
import { useI18n } from '../lib/i18n';

interface Props {
  checkIn: string | null;
  checkOut: string | null;
  onChange: (checkIn: string | null, checkOut: string | null) => void;
  /** Notti non disponibili (YYYY-MM-DD) */
  unavailable: Set<string>;
  minDate: string;
  maxDate: string;
  months?: number;
  loading?: boolean;
}

export function DateRangePicker({ checkIn, checkOut, onChange, unavailable, minDate, maxDate, months = 2, loading }: Props) {
  const { t } = useI18n();
  const c = t.calendar;
  const start = fromIso(checkIn ?? minDate);
  const [view, setView] = useState({ year: start.getUTCFullYear(), month: start.getUTCMonth() });

  const selectingCheckOut = Boolean(checkIn && !checkOut);

  /** Prima notte occupata dopo il check-in: è l'ultimo giorno valido come partenza. */
  const lastCheckOut = useMemo(() => {
    if (!checkIn || !selectingCheckOut) return maxDate;
    for (let d = checkIn; d < maxDate; d = addDays(d, 1)) if (unavailable.has(d)) return d;
    return maxDate;
  }, [checkIn, selectingCheckOut, unavailable, maxDate]);

  const minView = fromIso(minDate);
  const maxView = fromIso(maxDate);
  const canPrev = view.year > minView.getUTCFullYear() || (view.year === minView.getUTCFullYear() && view.month > minView.getUTCMonth());
  const lastShown = new Date(Date.UTC(view.year, view.month + months - 1, 1));
  const canNext = lastShown < new Date(Date.UTC(maxView.getUTCFullYear(), maxView.getUTCMonth(), 1));

  const shift = (delta: number) =>
    setView(({ year, month }) => {
      const d = new Date(Date.UTC(year, month + delta, 1));
      return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
    });

  function isDisabled(date: string): boolean {
    if (selectingCheckOut && checkIn) return date <= checkIn || date > lastCheckOut;
    return date < minDate || date >= maxDate || unavailable.has(date);
  }

  function handleClick(date: string) {
    if (selectingCheckOut && checkIn) {
      if (date > checkIn && date <= lastCheckOut) return onChange(checkIn, date);
      if (!unavailable.has(date) && date >= minDate) return onChange(date, null);
      return;
    }
    if (!isDisabled(date)) onChange(date, null);
  }

  return (
    <div className={`calendar${loading ? ' is-loading' : ''}`}>
      <div className="calendar__nav">
        <button type="button" className="icon-btn" onClick={() => shift(-1)} disabled={!canPrev} aria-label={c.prev}>
          ‹
        </button>
        <span className="calendar__hint">
          {selectingCheckOut ? c.selectDeparture : c.selectArrival}
        </span>
        <button type="button" className="icon-btn" onClick={() => shift(1)} disabled={!canNext} aria-label={c.next}>
          ›
        </button>
      </div>
      <div className="calendar__months">
        {Array.from({ length: months }, (_, i) => {
          const d = new Date(Date.UTC(view.year, view.month + i, 1));
          const y = d.getUTCFullYear();
          const m = d.getUTCMonth();
          return (
            <div className="calendar__month" key={`${y}-${m}`}>
              <h4 className="calendar__title">{monthTitle(y, m, t.locale)}</h4>
              <div className="calendar__grid" role="grid">
                {c.weekdays.map((w) => (
                  <span key={w} className="calendar__weekday">
                    {w}
                  </span>
                ))}
                {monthGrid(y, m).map((date, idx) => {
                  if (!date) return <span key={`e${idx}`} />;
                  const disabled = isDisabled(date);
                  const booked = unavailable.has(date) && date >= minDate;
                  const isStart = date === checkIn;
                  const isEnd = date === checkOut;
                  const inRange = Boolean(checkIn && checkOut && date > checkIn && date < checkOut);
                  const cls = [
                    'calendar__day',
                    booked && 'is-booked',
                    isStart && 'is-start',
                    isEnd && 'is-end',
                    inRange && 'is-range',
                    checkIn && checkOut && isStart && 'has-range',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <button
                      type="button"
                      key={date}
                      className={cls}
                      disabled={disabled}
                      onClick={() => handleClick(date)}
                      aria-pressed={isStart || isEnd}
                      aria-label={`${date}${booked ? ` (${c.booked})` : ''}`}
                    >
                      {Number(date.slice(8))}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="calendar__legend">
        <span>
          <i className="dot dot--free" /> {c.available}
        </span>
        <span>
          <i className="dot dot--booked" /> {c.unavailable}
        </span>
        {(checkIn || checkOut) && (
          <button type="button" className="link-btn" onClick={() => onChange(null, null)}>
            {c.clear}
          </button>
        )}
      </div>
    </div>
  );
}
