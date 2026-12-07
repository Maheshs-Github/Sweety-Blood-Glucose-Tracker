import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { getTodayDateString } from '../utils/dates';
import ReadingForm from '../components/ReadingForm';
import ReadingList from '../components/ReadingList';
import LearnPanel from '../components/LearnPanel';

export default function Dashboard() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [editingReading, setEditingReading] = useState(null);

  const fetchReadings = useCallback(async (dateToLoad) => {
    setLoading(true);
    setListError('');
    try {
      const res = await api.get('/readings', { params: { date: dateToLoad } });
      setReadings(res.data.data);
    } catch (err) {
      setListError(getErrorMessage(err, 'Failed to load readings.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReadings(selectedDate);
  }, [selectedDate, fetchReadings]);

  function handleDateChange(nextDate) {
    setEditingReading(null);
    setSelectedDate(nextDate || today);
  }

  function handleSaved(savedReading) {
    setEditingReading(null);
    if (savedReading.date !== selectedDate) {
      setSelectedDate(savedReading.date);
    } else {
      fetchReadings(selectedDate);
    }
  }

  async function handleDelete(reading) {
    setListError('');
    try {
      await api.delete(`/readings/${reading.id}`);
      if (editingReading?.id === reading.id) {
        setEditingReading(null);
      }
      fetchReadings(selectedDate);
    } catch (err) {
      setListError(getErrorMessage(err, 'Failed to delete reading.'));
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Daily Readings</h1>
          <p className="muted">Record up to 4 glucose readings per day.</p>
        </div>

        <label className="date-filter">
          <span>Viewing date</span>
          <input
            type="date"
            value={selectedDate}
            max={today}
            onChange={(e) => handleDateChange(e.target.value)}
          />
        </label>
      </div>

      {listError && (
        <div className="error-box" role="alert">
          {listError}
        </div>
      )}

      <div className="dashboard-grid">
        <ReadingForm
          selectedDate={selectedDate}
          editingReading={editingReading}
          onSaved={handleSaved}
          onCancelEdit={() => setEditingReading(null)}
        />

        <LearnPanel />

        <ReadingList
          readings={readings}
          selectedDate={selectedDate}
          loading={loading}
          editingId={editingReading?.id}
          onEdit={(reading) => setEditingReading(reading)}
          onDelete={handleDelete}
        />
      </div>
    </div>
  );
}

