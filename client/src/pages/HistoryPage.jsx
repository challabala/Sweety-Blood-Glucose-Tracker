import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios';
import { deleteReading, fetchReadings } from '../api/readings.api';
import AlertBanner from '../components/AlertBanner';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import LoadingSpinner from '../components/LoadingSpinner';
import ReadingPagination from '../components/ReadingPagination';
import {
  formatDisplayDate,
  getGlucoseStatus,
  getSlotLabel,
  getTodayDateString,
} from '../utils/readings';

function HistoryPage() {
  const location = useLocation();
  const today = getTodayDateString();

  const [readings, setReadings] = useState([]);
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState(
    location.state?.successMessage || ''
  );
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;

    fetchReadings(dateFilter || undefined, { page, limit: pageSize })
      .then((data) => {
        if (active) {
          setReadings(data.readings);
          setPagination(data.pagination);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load reading history.'));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [dateFilter, page, pageSize, refreshTick]);

  async function handleConfirmDelete() {
    if (!readingToDelete) return;
    setDeleting(true);
    setError('');

    try {
      await deleteReading(readingToDelete.id);
      setReadingToDelete(null);
      setSuccessMessage('Reading deleted successfully.');
      if (readings.length === 1 && page > 1) {
        setLoading(true);
        setPage((currentPage) => currentPage - 1);
      } else {
        setLoading(true);
        setRefreshTick((prev) => prev + 1);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete reading.'));
      setReadingToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-teal-600 uppercase">
            Logbook
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Reading History
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse, filter, edit, or remove your saved blood glucose readings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="date"
            max={today}
            aria-label="Filter readings by date"
            value={dateFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setDateFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setPage(1);
                setDateFilter('');
              }}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Filter
            </button>
          )}
          <Link
            to="/readings/new"
            className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-teal-700"
          >
            + Add Reading
          </Link>
        </div>
      </section>

      <AlertBanner
        variant="success"
        message={successMessage}
        onDismiss={() => setSuccessMessage('')}
      />
      <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <LoadingSpinner label="Loading reading history..." />
        ) : readings.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-600">
              {dateFilter
                ? `No readings recorded for ${formatDisplayDate(dateFilter)}.`
                : 'You have not recorded any blood glucose readings yet.'}
            </p>
            <Link
              to="/readings/new"
              className="mt-4 inline-flex rounded-xl border border-teal-600 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
            >
              Add a Reading
            </Link>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                  <tr>
                    <th className="px-6 py-3.5">Date</th>
                    <th className="px-6 py-3.5">Time Slot</th>
                    <th className="px-6 py-3.5">Glucose Value</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {readings.map((reading) => {
                    const status = getGlucoseStatus(reading.value);
                    return (
                      <tr key={reading.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-4 font-medium text-slate-900">
                          {formatDisplayDate(reading.readingDate)}
                        </td>
                        <td className="px-6 py-4 text-slate-700">
                          {getSlotLabel(reading.slot)}
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-900">
                          {reading.value} mg/dl
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/readings/${reading.id}/edit`}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => setReadingToDelete(reading)}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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

            {/* Mobile cards */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {readings.map((reading) => {
                const status = getGlucoseStatus(reading.value);
                return (
                  <li key={reading.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {formatDisplayDate(reading.readingDate)}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          {getSlotLabel(reading.slot)}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-lg font-bold text-slate-900">
                        {reading.value}{' '}
                        <span className="text-xs font-medium text-slate-500">
                          mg/dl
                        </span>
                      </p>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/readings/${reading.id}/edit`}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setReadingToDelete(reading)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {pagination && pagination.totalItems > 0 && (
          <ReadingPagination
            currentPage={page}
            totalPages={pagination.totalPages}
            limit={pageSize}
            loading={loading}
            onPageChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
            }}
            onLimitChange={(nextLimit) => {
              setLoading(true);
              setPageSize(nextLimit);
              setPage(1);
            }}
          />
        )}
      </section>

      <ConfirmDeleteModal
        reading={readingToDelete}
        isDeleting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setReadingToDelete(null)}
      />
    </main>
  );
}

export default HistoryPage;
