import { formatDecimal } from '../../utils/format';

/** One big number with its description. */
export default function KpiCard({ value, label }) {
  return (
    <div className="kpi">
      <span className="kpi__value">{formatDecimal(value)}</span>
      <span className="kpi__label">{label}</span>
    </div>
  );
}