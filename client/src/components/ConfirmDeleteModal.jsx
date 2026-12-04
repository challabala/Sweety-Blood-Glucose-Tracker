import { formatDisplayDate, getSlotLabel } from '../utils/readings';

function ConfirmDeleteModal({ reading, isDeleting, onConfirm, onCancel }) {
  if (!reading) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h2 id="delete-modal-title" className="text-lg font-bold text-slate-900">
          Delete Reading?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Are you sure you want to delete your{' '}
          <span className="font-semibold text-slate-900">
            {getSlotLabel(reading.slot)}
          </span>{' '}
          reading of{' '}
          <span className="font-semibold text-slate-900">
            {reading.value} mg/dl
          </span>{' '}
          on{' '}
          <span className="font-semibold text-slate-900">
            {formatDisplayDate(reading.readingDate)}
          </span>
          ? This action cannot be undone.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete Reading'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDeleteModal;
