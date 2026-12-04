import { useEffect, useState } from 'react';
import { getApiErrorMessage } from '../api/axios';
import { fetchReports } from '../api/reports.api';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  formatDisplayDate,
  getSlotLabel,
  getTodayDateString,
} from '../utils/readings';

function ReportSummaryCard({ title, subtitle, report, children }) {
  if (!report) return null;

  return (
    <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="border-b border-slate-100 pb-4">
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>
        <p className="mt-0.5 text-xs font-medium text-slate-500">{subtitle}</p>
        <p className="mt-1 text-xs text-slate-500">
          {report.startDate === report.endDate
            ? formatDisplayDate(report.startDate)
            : `${formatDisplayDate(report.startDate)} – ${formatDisplayDate(
                report.endDate
              )}`}
        </p>
      </div>

      {report.count === 0 ? (
        <div className="flex flex-1 items-center justify-center py-8 text-center">
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600">
            {report.message}
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-rose-50/70 p-3.5">
              <dt className="text-xs font-semibold text-rose-700 uppercase">
                Highest
              </dt>
              <dd className="mt-1 text-xl font-bold text-slate-900">
                {report.max}{' '}
                <span className="text-xs font-normal text-slate-500">mg/dl</span>
              </dd>
            </div>
            <div className="rounded-xl bg-amber-50/70 p-3.5">
              <dt className="text-xs font-semibold text-amber-700 uppercase">
                Lowest
              </dt>
              <dd className="mt-1 text-xl font-bold text-slate-900">
                {report.min}{' '}
                <span className="text-xs font-normal text-slate-500">mg/dl</span>
              </dd>
            </div>
            <div className="rounded-xl bg-teal-50/70 p-3.5">
              <dt className="text-xs font-semibold text-teal-700 uppercase">
                Average
              </dt>
              <dd className="mt-1 text-xl font-bold text-slate-900">
                {report.average}{' '}
                <span className="text-xs font-normal text-slate-500">mg/dl</span>
              </dd>
            </div>
            <div className="rounded-xl bg-sky-50/70 p-3.5">
              <dt className="text-xs font-semibold text-sky-700 uppercase">
                Readings
              </dt>
              <dd className="mt-1 text-xl font-bold text-slate-900">
                {report.count}
              </dd>
            </div>
          </dl>

          {children}
        </div>
      )}
    </section>
  );
}

function ReportsPage() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    fetchReports(selectedDate)
      .then((data) => {
        if (active) {
          setReports(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load glucose reports.'));
          setReports(null);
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
  }, [selectedDate]);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-teal-600 uppercase">
            Analytics
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Glucose Reports
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare daily, month-to-date, and previous-month blood glucose trends.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="report-date"
            className="text-sm font-semibold text-slate-700"
          >
            Report Date:
          </label>
          <input
            id="report-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => {
              setLoading(true);
              setSelectedDate(e.target.value);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none"
          />
        </div>
      </section>

      <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Generating reports..." />
      ) : (
        reports && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <ReportSummaryCard
              title="Daily Report"
              subtitle="Selected calendar date"
              report={reports.daily}
            >
              {reports.daily.readings.length > 0 && (
                <div className="border-t border-slate-100 pt-4">
                  <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    Slot Breakdown
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {reports.daily.readings.map((reading) => (
                      <li
                        key={reading.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                      >
                        <span className="font-medium text-slate-700">
                          {getSlotLabel(reading.slot)}
                        </span>
                        <span className="font-bold text-slate-900">
                          {reading.value} mg/dl
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </ReportSummaryCard>

            <ReportSummaryCard
              title="Month-to-Date Report"
              subtitle="From 1st of selected month"
              report={reports.monthToDate}
            />

            <ReportSummaryCard
              title="Previous-Month Report"
              subtitle="Full previous calendar month"
              report={reports.previousMonth}
            />
          </div>
        )
      )}
    </main>
  );
}

export default ReportsPage;
