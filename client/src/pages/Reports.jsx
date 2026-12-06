import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { formatReadableDate, getTodayDateString } from '../utils/dates';
import ReportCard from '../components/ReportCard';

export default function Reports() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [daily, setDaily] = useState(null);
  const [monthToDate, setMonthToDate] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      api.get('/reports/daily', { params: { date: selectedDate } }),
      api.get('/reports/month-to-date', { params: { date: selectedDate } }),
      api.get('/reports/monthly', { params: { date: selectedDate } }),
    ])
      .then(([dailyRes, mtdRes, monthlyRes]) => {
        if (!active) return;
        setDaily(dailyRes.data);
        setMonthToDate(mtdRes.data);
        setMonthly(monthlyRes.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err, 'Failed to load reports.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedDate]);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Glucose Reports</h1>
          <p className="muted">Daily, month-to-date, and previous-month summaries.</p>
        </div>

        <label className="date-filter">
          <span>Reference date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || today)}
          />
        </label>
      </div>

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="muted">Loading reports...</p>
      ) : (
        <>
          <div className="reports-grid">
            <ReportCard
              title="Daily"
              subtitle="Selected day"
              report={daily}
            />
            <ReportCard
              title="Month-to-date"
              subtitle="1st of month through selected day"
              report={monthToDate}
            />
            <ReportCard
              title="Monthly"
              subtitle="Full previous calendar month"
              report={monthly}
            />
          </div>

          <section className="card daily-breakdown">
            <div className="card-header">
              <h2>Daily readings — {formatReadableDate(selectedDate)}</h2>
            </div>

            {!daily || daily.readings.length === 0 ? (
              <div className="empty-state compact">
                <p>No readings for this period yet.</p>
              </div>
            ) : (
              <ul className="reading-list">
                {daily.readings.map((reading) => (
                  <li key={reading.id} className="reading-item">
                    <span className="reading-slot">{reading.slotLabel}</span>
                    <div className="reading-value-row">
                      <strong className="reading-value">{reading.value}</strong>
                      <span className="unit">mg/dl</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

