import { euro, mediumDate } from '../lib/format';
import { useI18n } from '../lib/i18n';
import type { Quote } from '../lib/types';

export function PriceSummary({ quote, compact }: { quote: Quote; compact?: boolean }) {
  const avg = Math.round(quote.accommodation / quote.nights);
  const { t } = useI18n();
  const loc = t.locale;
  const eur = (c: number) => euro(c, loc);
  return (
    <div className="price-summary">
      {!compact && (
        <dl className="price-summary__stay">
          <div>
            <dt>{t.price.arrival}</dt>
            <dd>{mediumDate(quote.checkIn, loc)}</dd>
          </div>
          <div>
            <dt>{t.price.departure}</dt>
            <dd>{mediumDate(quote.checkOut, loc)}</dd>
          </div>
          <div>
            <dt>{t.price.guests}</dt>
            <dd>{t.units.guests(quote.adults, quote.children)}</dd>
          </div>
        </dl>
      )}
      <ul className="price-summary__lines">
        <li>
          <span>
            {eur(avg)} × {t.units.nights(quote.nights)}
          </span>
          <span>{eur(quote.accommodation)}</span>
        </li>
        {quote.extraGuests > 0 && (
          <li>
            <span>{t.price.extraGuests}</span>
            <span>{eur(quote.extraGuests)}</span>
          </li>
        )}
        <li>
          <span>{t.price.cleaning}</span>
          <span>{eur(quote.cleaningFee)}</span>
        </li>
        {quote.touristTax > 0 && (
          <li>
            <span>{t.price.touristTax}</span>
            <span>{eur(quote.touristTax)}</span>
          </li>
        )}
        <li className="price-summary__total">
          <span>{t.price.total}</span>
          <span>{eur(quote.total)}</span>
        </li>
      </ul>
    </div>
  );
}
