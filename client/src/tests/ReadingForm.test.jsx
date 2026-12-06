import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ReadingForm from '../components/ReadingForm';
import api from '../api/client';

vi.mock('../api/client', () => ({
  default: {
    post: vi.fn(),
    put: vi.fn(),
  },
  getErrorMessage: (err, fallback) =>
    err?.response?.data?.error?.message || fallback,
}));

describe('ReadingForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows required error when glucose value is empty without calling API', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();

    render(
      <ReadingForm
        selectedDate="2026-12-06"
        editingReading={null}
        onSaved={onSaved}
        onCancelEdit={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter a glucose value.'
    );
    expect(api.post).not.toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('shows server validation error when 39 or 601 is rejected', async () => {
    const user = userEvent.setup();

    for (const invalidVal of ['39', '601']) {
      api.post.mockRejectedValueOnce({
        response: {
          data: {
            error: {
              message: 'Value must be between 40 and 600 mg/dl.',
              field: 'value',
            },
          },
        },
      });

      const { unmount } = render(
        <ReadingForm
          selectedDate="2026-12-06"
          editingReading={null}
          onSaved={vi.fn()}
          onCancelEdit={vi.fn()}
        />
      );

      const input = screen.getByLabelText('Glucose value (mg/dl)');
      await user.clear(input);
      await user.type(input, invalidVal);
      await user.click(screen.getByRole('button', { name: 'Add reading' }));

      expect(api.post).toHaveBeenCalledWith('/readings', {
        date: '2026-12-06',
        slot: 'MORNING_FASTING',
        value: invalidVal,
      });
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Value must be between 40 and 600 mg/dl.'
      );
      unmount();
    }
  });

  it('calls POST /readings with the selected date, slot, and value and clears input on success', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const savedReading = {
      id: 10,
      date: '2026-12-05',
      slot: 'AFTER_LUNCH',
      slotLabel: 'After lunch',
      value: 142,
    };
    api.post.mockResolvedValueOnce({ data: { reading: savedReading } });

    render(
      <ReadingForm
        selectedDate="2026-12-05"
        editingReading={null}
        onSaved={onSaved}
        onCancelEdit={vi.fn()}
      />
    );

    await user.selectOptions(screen.getByLabelText('Time slot'), 'AFTER_LUNCH');
    const valueInput = screen.getByLabelText('Glucose value (mg/dl)');
    await user.type(valueInput, '142');
    await user.click(screen.getByRole('button', { name: 'Add reading' }));

    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/readings', {
      date: '2026-12-05',
      slot: 'AFTER_LUNCH',
      value: '142',
    });
    expect(onSaved).toHaveBeenCalledWith(savedReading, false);
    expect(valueInput).toHaveValue('');
  });

  it('prefills fields and calls PUT /readings/:id in edit mode', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const editingReading = {
      id: 42,
      date: '2026-12-04',
      slot: 'AFTER_DINNER',
      value: 165,
    };
    const updatedReading = { ...editingReading, value: 158 };
    api.put.mockResolvedValueOnce({ data: { reading: updatedReading } });

    render(
      <ReadingForm
        selectedDate="2026-12-04"
        editingReading={editingReading}
        onSaved={onSaved}
        onCancelEdit={vi.fn()}
      />
    );

    const valueInput = screen.getByLabelText('Glucose value (mg/dl)');
    expect(valueInput).toHaveValue('165');

    await user.clear(valueInput);
    await user.type(valueInput, '158');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(api.put).toHaveBeenCalledWith('/readings/42', {
      date: '2026-12-04',
      slot: 'AFTER_DINNER',
      value: '158',
    });
    expect(onSaved).toHaveBeenCalledWith(updatedReading, true);
  });
});

