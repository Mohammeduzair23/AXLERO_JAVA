import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { formatCompact, formatDecimal } from '../../utils/format';
import { MAX_PIE_SLICES } from '../../utils/chartFit';
import { CHART_LABELS, describeWidget } from '../../utils/labels';
import { CHART_COLORS, PIE_COLORS } from './chartTheme';
import KpiCard from './KpiCard';

const CHART_HEIGHT = 320;
const MARGIN = { top: 8, right: 12, bottom: 0, left: 0 };
const TICK = { fill: CHART_COLORS.axis, fontSize: 12 };

/**
 * Draws any chart type from the response of a metric query ({ metricField, aggregationType, groupBy, data }).
 * The builder preview uses it now; the dashboard view reuses it, so a widget looks the same in both places.
 */
export default function ChartRenderer({ chartType, response, height = CHART_HEIGHT }) {
  const animate = !usePrefersReducedMotion();
  const points = response.data;
  const series = describeWidget({
    aggregationType: response.aggregationType,
    metricField: response.metricField,
    groupByField: response.groupBy,
  });

  if (chartType === 'KPI') return <KpiCard value={points[0]?.value ?? 0} label={series} />;

  const tooltip = <Tooltip key="tooltip" formatter={(value, name) => [formatDecimal(value), name]} />;
  // Shared by the bar, line and area charts (an array with keys, so Recharts reads each part).
  const cartesianParts = [
    <CartesianGrid key="grid" strokeDasharray="3 3" vertical={false} stroke={CHART_COLORS.grid} />,
    <XAxis key="x" dataKey="label" tickLine={false} axisLine={false} minTickGap={16} tick={TICK} />,
    <YAxis key="y" tickLine={false} axisLine={false} width={56} tickFormatter={formatCompact} tick={TICK} />,
    tooltip,
  ];

  let chart;
  switch (chartType) {
    case 'BAR':
      chart = (
        <BarChart data={points} margin={MARGIN}>
          {cartesianParts}
          <Bar dataKey="value" name={series} fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} maxBarSize={56} isAnimationActive={animate} />
        </BarChart>
      );
      break;
    case 'LINE':
      chart = (
        <LineChart data={points} margin={MARGIN}>
          {cartesianParts}
          <Line type="monotone" dataKey="value" name={series} stroke={CHART_COLORS.primary} strokeWidth={2.5} dot={points.length <= 31} isAnimationActive={animate} />
        </LineChart>
      );
      break;
    case 'AREA':
      chart = (
        <AreaChart data={points} margin={MARGIN}>
          {cartesianParts}
          <Area type="monotone" dataKey="value" name={series} stroke={CHART_COLORS.primary} strokeWidth={2.5} fill={CHART_COLORS.primary} fillOpacity={0.15} isAnimationActive={animate} />
        </AreaChart>
      );
      break;
    case 'PIE':
      chart = (
        <PieChart>
          <Pie data={points} dataKey="value" nameKey="label" innerRadius="55%" outerRadius="85%" paddingAngle={2} isAnimationActive={animate}>
            {points.map((point, index) => (
              <Cell key={point.label} fill={PIE_COLORS[index % PIE_COLORS.length]} />
            ))}
          </Pie>
          {tooltip}
          {/* With many slices the legend is taller than the chart and spills over the page; the tooltip names each slice instead. */}
          {points.length <= MAX_PIE_SLICES && <Legend />}
        </PieChart>
      );
      break;
    default:
      return null;
  }

  return (
    <figure className="chart">
      <div className="chart__canvas" style={{ height }} aria-hidden="true">
        <ResponsiveContainer width="100%" height={height}>
          {chart}
        </ResponsiveContainer>
      </div>
      {/* The drawing is hidden from screen readers, so the same numbers are offered as a table. */}
      <table className="sr-only">
        <caption>{`${CHART_LABELS[chartType]} chart: ${series}`}</caption>
        <thead>
          <tr>
            <th scope="col">Group</th>
            <th scope="col">Value</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <th scope="row">{point.label}</th>
              <td>{formatDecimal(point.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}