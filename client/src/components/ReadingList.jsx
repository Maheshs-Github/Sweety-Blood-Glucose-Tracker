import { formatReadableDate } from '../utils/dates';

function getRangeTone(value) {
  if (value < 70) return { label: 'Low', className: 'badge badge-low' };
  if (value > 180) return { label: 'High', className: 'badge badge-high' };
  return { label: 'In range', className: 'badge badge-normal' };
}

export default function ReadingList({
  readings,
  selectedDate,
  loading,
  editingId,
  onEdit,
  onDelete,
}) {
  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2>Readings for {formatReadableDate(selectedDate)}</h2>
          <p className="muted">{readings.length} of 4 daily slots used</p>
        </div>
      </div>

      {loading ? (
        <p className="muted">Loading readings...</p>
      ) : readings.length === 0 ? (
        <div className="empty-state">
          <p>No readings for this date yet.</p>
          <p className="muted">Use the form to add your first reading for this day.</p>
        </div>
      ) : (
        <ul className="reading-list">
          {readings.map((reading) => {
            const tone = getRangeTone(reading.value);
            const isEditing = editingId === reading.id;

            return (
              <li
                key={reading.id}
                className={`reading-item ${isEditing ? 'reading-item-active' : ''}`}
              >
                <div className="reading-main">
                  <span className="reading-slot">{reading.slotLabel}</span>
                  <div className="reading-value-row">
                    <strong className="reading-value">{reading.value}</strong>
                    <span className="unit">mg/dl</span>
                    <span className={tone.className}>{tone.label}</span>
                  </div>
                </div>

                <div className="reading-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onEdit(reading)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => onDelete(reading)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

