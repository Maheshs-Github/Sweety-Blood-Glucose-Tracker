import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { formatReadableDate } from '../utils/dates';
import { getRangeTone } from '../utils/readingTone';
import ReadingForm from '../components/ReadingForm';

export default function AllReadings() {
  const [readings, setReadings] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingReading, setEditingReading] = useState(null);

  const fetchAllReadings = useCallback(async (targetPage, targetLimit) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/readings', {
        params: { page: targetPage, limit: targetLimit },
      });
      setReadings(res.data.data);
      setPage(res.data.page);
      setLimit(res.data.limit);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load readings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllReadings(page, limit);
  }, [page, limit, fetchAllReadings]);

  function handleLimitChange(nextLimit) {
    setEditingReading(null);
    setPage(1);
    setLimit(Number(nextLimit));
  }

  function handleSaved() {
    setEditingReading(null);
    fetchAllReadings(page, limit);
  }

  async function handleDelete(reading) {
    setError('');
    try {
      await api.delete(`/readings/${reading.id}`);
      if (editingReading?.id === reading.id) {
        setEditingReading(null);
      }
      const nextPage = readings.length === 1 && page > 1 ? page - 1 : page;
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        fetchAllReadings(page, limit);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete reading.'));
    }
  }

  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>All Readings</h1>
          <p className="muted">Browse and manage all recorded glucose readings across dates.</p>
        </div>

        <label className="date-filter">
          <span>Per page</span>
          <select value={limit} onChange={(e) => handleLimitChange(e.target.value)}>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </label>
      </div>

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      {editingReading && (
        <div className="edit-panel">
          <ReadingForm
            selectedDate={editingReading.date}
            editingReading={editingReading}
            onSaved={handleSaved}
            onCancelEdit={() => setEditingReading(null)}
          />
        </div>
      )}

      <section className="card">
        <div className="card-header">
          <div>
            <h2>Reading history</h2>
            <p className="muted">
              {total === 0
                ? 'No readings logged yet'
                : `Showing ${startItem}–${endItem} of ${total} readings`}
            </p>
          </div>
        </div>

        {loading ? (
          <p className="muted loading-status">
            <span className="spinner" aria-hidden="true" />
            Loading readings...
          </p>
        ) : readings.length === 0 ? (
          <div className="empty-state">
            <p>No readings recorded yet.</p>
            <p className="muted">Add a reading on the Dashboard to see it here.</p>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="readings-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time slot</th>
                    <th>Glucose</th>
                    <th>Status</th>
                    <th className="actions-col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((reading) => {
                    const tone = getRangeTone(reading.value);
                    const isEditing = editingReading?.id === reading.id;

                    return (
                      <tr key={reading.id} className={isEditing ? 'row-active' : ''}>
                        <td>{formatReadableDate(reading.date)}</td>
                        <td>{reading.slotLabel}</td>
                        <td>
                          <strong>{reading.value}</strong> <span className="unit">mg/dl</span>
                        </td>
                        <td>
                          <span className={tone.className}>{tone.label}</span>
                        </td>
                        <td className="actions-col">
                          <div className="reading-actions">
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => setEditingReading(reading)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDelete(reading)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span className="muted">
                Page {page} of {Math.max(totalPages, 1)}
              </span>

              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

