import { euro, guestsLabel, mediumDate, plural } from '../lib/format';
import type { Quote } from '../lib/types';

export function PriceSummary({ quote, compact }: { quote: Quote; compact?: boolean }) {
  const avg = Math.round(quote.accommodation / quote.nights);
  return (
    <div className="price-summary">
      {!compact && (
        <dl className="price-summary__stay">
          <div>
            <dt>Arrivo</dt>
            <dd>{mediumDate(quote.checkIn)}</dd>
          </div>
          <div>
            <dt>Partenza</dt>
            <dd>{mediumDate(quote.checkOut)}</dd>
          </div>
          <div>
            <dt>Ospiti</dt>
            <dd>{guestsLabel(quote.adults, quote.children)}</dd>
          </div>
        </dl>
      )}
      <ul className="price-summary__lines">
        <li>
          <span>
            {euro(avg)} × {plural(quote.nights, 'notte', 'notti')}
          </span>
          <span>{euro(quote.accommodation)}</span>
        </li>
        {quote.extraGuests > 0 && (
          <li>
            <span>Supplemento ospiti aggiuntivi</span>
            <span>{euro(quote.extraGuests)}</span>
          </li>
        )}
        <li>
          <span>Pulizia finale</span>
          <span>{euro(quote.cleaningFee)}</span>
        </li>
        {quote.touristTax > 0 && (
          <li>
            <span>Tassa di soggiorno</span>
            <span>{euro(quote.touristTax)}</span>
          </li>
        )}
        <li className="price-summary__total">
          <span>Totale</span>
          <span>{euro(quote.total)}</span>
        </li>
      </ul>
    </div>
  );
}
