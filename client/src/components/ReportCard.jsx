import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatReadableDate } from '../utils/dates';
import api, { getErrorMessage } from '../api/client';

const DISCLAIMER = 'General information only, not medical advice. Talk to your doctor for decisions about your health.';

export default function ReportCard({ title, subtitle, report, type, date }) {
  const [insights, setInsights] = useState(null);
  const [insightError, setInsightError] = useState('');
  const [insightLoading, setInsightLoading] = useState(false);
  const closeInsights = () => setInsights(null);

  useEffect(() => {
    if (!insights) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') closeInsights();
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [insights]);

  const rangeText = report?.range
    ? report.range.from === report.range.to
      ? formatReadableDate(report.range.from)
      : `${formatReadableDate(report.range.from)} — ${formatReadableDate(report.range.to)}`
    : '';

  return (
    <>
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
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={insightLoading || !report || report.count === 0}
        onClick={async () => {
          setInsightLoading(true);
          setInsightError('');
          setInsights(null);
          try {
            const response = await api.post('/ai/insights', { type, date });
            setInsights(response.data);
          } catch (error) {
            setInsightError(getErrorMessage(error, 'Insights are unavailable right now. Please try again.'));
          } finally {
            setInsightLoading(false);
          }
        }}
      >
        {insightLoading ? 'Preparing insights…' : 'Get insights'}
      </button>
      {insightError && <div className="error-box" role="alert">{insightError}</div>}
      </article>
      {insights && createPortal(
        <div className="insight-dialog-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeInsights();
        }}>
          <section className="insight-dialog" role="dialog" aria-modal="true" aria-labelledby={`insight-title-${type}`}>
            <div className="insight-dialog-header">
              <div>
                <p className="insight-eyebrow">Glucose report</p>
                <h2 id={`insight-title-${type}`}>Your {title.toLowerCase()} insights</h2>
              </div>
              <button type="button" className="insight-close" autoFocus onClick={closeInsights} aria-label="Close insights">
                <span aria-hidden="true">×</span>
              </button>
            </div>
            <div className="insight-result" aria-live="polite">
              {insights.empty ? <p>No readings for this period yet.</p> : (
                <>
                  <ul>{insights.bullets.map((item, index) => <li key={index}>{item}</li>)}</ul>
                  {insights.tip && <p><strong>Lifestyle tip:</strong> {insights.tip}</p>}
                  {insights.emergency && <p className="insight-emergency" role="alert">{insights.emergencyLine}</p>}
                  <p className="ai-disclaimer">{DISCLAIMER}</p>
                </>
              )}
            </div>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}

