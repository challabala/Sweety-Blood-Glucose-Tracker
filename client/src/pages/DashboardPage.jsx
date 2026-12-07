import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios';
import { deleteReading } from '../api/readings.api';
import { fetchReports } from '../api/reports.api';
import AlertBanner from '../components/AlertBanner';
import ConfirmDeleteModal from '../components/ConfirmDeleteModal';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/useAuth';
import {
  formatDisplayDate,
  getGlucoseStatus,
  getSlotLabel,
  getTodayDateString,
} from '../utils/readings';

const MonthlyGlucoseChart = lazy(() => import('../components/MonthlyGlucoseChart'));

function DashboardPage() {
  const { user } = useAuth();
  const location = useLocation();
  const today = getTodayDateString();

  const [selectedDate, setSelectedDate] = useState(
    location.state?.selectedDate || today
  );
  const [dailyReport, setDailyReport] = useState(null);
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

    fetchReports(selectedDate)
      .then((data) => {
        if (active) {
          setDailyReport(data.daily);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load dashboard readings.'));
          setDailyReport(null);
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
  }, [selectedDate, refreshTick]);

  async function handleConfirmDelete() {
    if (!readingToDelete) return;
    setDeleting(true);
    setError('');

    try {
      await deleteReading(readingToDelete.id);
      setReadingToDelete(null);
      setSuccessMessage('Reading deleted successfully.');
      setLoading(true);
      setRefreshTick((prev) => prev + 1);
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
            Daily Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Welcome, {user?.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Showing blood glucose summary for{' '}
            <span className="font-semibold text-slate-900">
              {formatDisplayDate(selectedDate)}
            </span>
            .
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <label htmlFor="dashboard-date" className="sr-only">
              Selected date
            </label>
            <input
              id="dashboard-date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => {
                setSuccessMessage('');
                setLoading(true);
                setSelectedDate(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none sm:w-auto"
            />
          </div>

          <Link
            to={`/readings/new?date=${selectedDate}`}
            className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-teal-700"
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

      {loading ? (
        <LoadingSpinner label="Loading daily readings..." />
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Highest"
              value={dailyReport?.max}
              unit="mg/dl"
              subtitle="Peak reading for selected date"
              accent="rose"
            />
            <StatCard
              title="Lowest"
              value={dailyReport?.min}
              unit="mg/dl"
              subtitle="Lowest reading for selected date"
              accent="amber"
            />
            <StatCard
              title="Average"
              value={dailyReport?.average}
              unit="mg/dl"
              subtitle="Rounded to 1 decimal place"
              accent="teal"
            />
            <StatCard
              title="Total Readings"
              value={dailyReport?.count ?? 0}
              unit="of 4 max"
              subtitle="Daily slot limit"
              accent="sky"
            />
          </section>

          <Suspense fallback={<div className="h-[320px] animate-pulse rounded-2xl bg-slate-100" />}>
            <MonthlyGlucoseChart />
          </Suspense>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Readings for {formatDisplayDate(selectedDate)}
                </h2>
                <p className="text-sm text-slate-500">
                  Track up to 4 time slots per calendar day.
                </p>
              </div>
              <Link
                to="/history"
                className="text-sm font-semibold text-teal-600 hover:text-teal-700"
              >
                View Full History &rarr;
              </Link>
            </div>

            {!dailyReport || dailyReport.readings.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-600">
                  {dailyReport?.message || 'No readings recorded for this date.'}
                </p>
                <Link
                  to={`/readings/new?date=${selectedDate}`}
                  className="mt-4 inline-flex rounded-xl border border-teal-600 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50"
                >
                  Log your first reading
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {dailyReport.readings.map((reading) => {
                  const status = getGlucoseStatus(reading.value);
                  return (
                    <li
                      key={reading.id}
                      className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-800">
                          {getSlotLabel(reading.slot)}
                        </span>
                        <span className="text-xl font-bold text-slate-900">
                          {reading.value}{' '}
                          <span className="text-xs font-medium text-slate-500">
                            mg/dl
                          </span>
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}
                        >
                          {status.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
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
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <ConfirmDeleteModal
        reading={readingToDelete}
        isDeleting={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setReadingToDelete(null)}
      />
    </main>
  );
}

export default DashboardPage;
