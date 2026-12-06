import { formatReadableDate } from '../utils/dates';

export default function ReportCard({ title, subtitle, report }) {
  const rangeText = report?.range
    ? report.range.from === report.range.to
      ? formatReadableDate(report.range.from)
      : `${formatReadableDate(report.range.from)} — ${formatReadableDate(report.range.to)}`
    : '';

  return (
    <article className="card report-card">
      <div className="report-card-header">
        <h3>{title}</h3>
        <p className="muted">{subtitle}</p>
        {rangeText && <span className="range-pill">{rangeText}</span>}
      </div>

      {!report || report.count === 0 ? (
        <div className="empty-state compact">
          <p>No readings for this period yet.</p>
        </div>
      ) : (
        <dl className="stats-grid">
          <div className="stat-box">
            <dt>Highest</dt>
            <dd>
              {report.highest} <span className="unit">mg/dl</span>
            </dd>
          </div>
          <div className="stat-box">
            <dt>Lowest</dt>
            <dd>
              {report.lowest} <span className="unit">mg/dl</span>
            </dd>
          </div>
          <div className="stat-box">
            <dt>Average</dt>
            <dd>
              {Number(report.average).toFixed(1)} <span className="unit">mg/dl</span>
            </dd>
          </div>
          <div className="stat-box">
            <dt>Readings</dt>
            <dd>{report.count}</dd>
          </div>
        </dl>
      )}
    </article>
  );
}

