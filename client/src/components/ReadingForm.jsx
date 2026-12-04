import { useState } from 'react';
import { getTodayDateString, READING_SLOTS } from '../utils/readings';
import AlertBanner from './AlertBanner';

function ReadingForm({
  initialValues,
  submitLabel = 'Save Reading',
  submitting = false,
  error = '',
  onSubmit,
  onCancel,
}) {
  const today = getTodayDateString();
  const [readingDate, setReadingDate] = useState(
    initialValues?.readingDate || today
  );
  const [slot, setSlot] = useState(initialValues?.slot || 'MORNING');
  const [value, setValue] = useState(
    initialValues?.value !== undefined && initialValues?.value !== null
      ? String(initialValues.value)
      : ''
  );

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit({
      readingDate,
      slot,
      value: value.trim() === '' ? '' : Number(value),
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <AlertBanner variant="error" message={error} />

      <div>
        <label
          htmlFor="readingDate"
          className="block text-sm font-semibold text-slate-700"
        >
          Date
        </label>
        <input
          id="readingDate"
          name="readingDate"
          type="date"
          max={today}
          value={readingDate}
          onChange={(e) => setReadingDate(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
        />
        <p className="mt-1 text-xs text-slate-500">
          Select today or any past calendar date (maximum 4 readings per day).
        </p>
      </div>

      <div>
        <label
          htmlFor="slot"
          className="block text-sm font-semibold text-slate-700"
        >
          Time Slot
        </label>
        <select
          id="slot"
          name="slot"
          value={slot}
          onChange={(e) => setSlot(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
        >
          {READING_SLOTS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="value"
          className="block text-sm font-semibold text-slate-700"
        >
          Glucose Value (mg/dl)
        </label>
        <input
          id="value"
          name="value"
          type="number"
          inputMode="numeric"
          step="1"
          placeholder="e.g., 115"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
        />
        <p className="mt-1 text-xs text-slate-500">
          Enter a whole number between 40 and 600 mg/dl.
        </p>
      </div>

      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-teal-700 disabled:opacity-50"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}

export default ReadingForm;
