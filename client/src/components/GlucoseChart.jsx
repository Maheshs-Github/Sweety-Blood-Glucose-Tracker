import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatReadableDate } from '../utils/dates';

const SLOT_SERIES = [
  { key: 'MORNING_FASTING', label: 'Morning (fasting)', color: '#0f766e' },
  { key: 'AFTER_BREAKFAST', label: 'After breakfast', color: '#2563eb' },
  { key: 'AFTER_LUNCH', label: 'After lunch', color: '#d97706' },
  { key: 'AFTER_DINNER', label: 'After dinner', color: '#dc2626' },
];

function formatShortAxisDate(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });
}

function buildChartData(readings) {
  const byDate = new Map();

  for (const reading of readings) {
    if (!byDate.has(reading.date)) {
      byDate.set(reading.date, {
        date: reading.date,
        label: formatShortAxisDate(reading.date),
      });
    }
    byDate.get(reading.date)[reading.slot] = reading.value;
  }

  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

export default function GlucoseChart({
  period,
  onPeriodChange,
  range,
  readings,
}) {
  const chartData = buildChartData(readings || []);

  const rangeLabel = range
    ? `${formatReadableDate(range.from)} — ${formatReadableDate(range.to)}`
    : '';

  return (
    <section className="card chart-card">
      <div className="card-header chart-header">
        <div>
          <h2>Monthly Glucose Trend</h2>
          <p className="muted">
            {rangeLabel || 'Readings over the selected month by time slot'}
          </p>
        </div>

        <div className="chart-toggle" role="group" aria-label="Chart period">
          <button
            type="button"
            className={`toggle-btn ${period === 'month-to-date' ? 'active' : ''}`}
            onClick={() => onPeriodChange('month-to-date')}
          >
            Month-to-date
          </button>
          <button
            type="button"
            className={`toggle-btn ${period === 'monthly' ? 'active' : ''}`}
            onClick={() => onPeriodChange('monthly')}
          >
            Previous month
          </button>
        </div>
      </div>

      {chartData.length === 0 ? (
        <div className="empty-state compact">
          <p>No readings for this period yet.</p>
        </div>
      ) : (
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis
                domain={[40, 'auto']}
                tick={{ fontSize: 12, fill: '#64748b' }}
                unit=" mg/dl"
                width={74}
              />
              <Tooltip
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.date
                    ? formatReadableDate(payload[0].payload.date)
                    : ''
                }
                formatter={(val, name) => [`${val} mg/dl`, name]}
              />
              <Legend />
              <ReferenceLine
                y={70}
                stroke="#ca8a04"
                strokeDasharray="4 4"
                ifOverflow="extendDomain"
              />
              <ReferenceLine
                y={180}
                stroke="#dc2626"
                strokeDasharray="4 4"
                ifOverflow="extendDomain"
              />
              {SLOT_SERIES.map((series) => (
                <Line
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  name={series.label}
                  stroke={series.color}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

