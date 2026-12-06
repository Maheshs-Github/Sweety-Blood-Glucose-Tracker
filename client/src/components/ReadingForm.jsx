import { useEffect, useState } from 'react';
import { SLOT_OPTIONS } from '../constants/slots';
import { getTodayDateString } from '../utils/dates';
import api, { getErrorMessage } from '../api/client';

export default function ReadingForm({
  selectedDate,
  editingReading,
  onSaved,
  onCancelEdit,
}) {
  const today = getTodayDateString();

  const [date, setDate] = useState(selectedDate || today);
  const [slot, setSlot] = useState(SLOT_OPTIONS[0].value);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setDate(selectedDate || today);
      setValue('');
      setError('');
    }
  }, [editingReading, selectedDate, today]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!value.trim()) {
      setError('Please enter a glucose value.');
      return;
    }
    if (!date) {
      setError('Please select a valid date.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingReading) {
        const res = await api.put(`/readings/${editingReading.id}`, {
          date,
          slot,
          value: value.trim(),
        });
        onSaved(res.data.reading, true);
      } else {
        const res = await api.post('/readings', {
          date,
          slot,
          value: value.trim(),
        });
        setValue('');
        onSaved(res.data.reading, false);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save reading.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card">
      <div className="card-header">
        <h2>{editingReading ? 'Edit reading' : 'Log a glucose reading'}</h2>
        {editingReading && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancelEdit}>
            Cancel edit
          </button>
        )}
      </div>

      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="stack-form">
        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Time slot</span>
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Glucose value (mg/dl)</span>
          <input
            type="text"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 120 (40 - 600)"
            required
          />
        </label>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting
            ? 'Saving...'
            : editingReading
            ? 'Save changes'
            : 'Add reading'}
        </button>
      </form>
    </section>
  );
}

