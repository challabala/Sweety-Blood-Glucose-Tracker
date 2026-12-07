import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { fetchMonthlyTrend } from '../api/reports.api';
import { getApiErrorMessage } from '../api/axios';
import { getTodayDateString } from '../utils/readings';

const SERIES = [
  { key: 'morning', name: 'Morning', color: '#0F766E' },
  { key: 'afterBreakfast', name: 'After breakfast', color: '#2563EB' },
  { key: 'afterLunch', name: 'After lunch', color: '#D97706' },
  { key: 'afterDinner', name: 'After dinner', color: '#DB2777' },
];

function formatMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}

function MonthlyGlucoseChart() {
  const currentMonth = getTodayDateString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    fetchMonthlyTrend(selectedMonth)
      .then((result) => {
        if (active) setChartData(result.data);
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, 'Unable to load monthly glucose trends.'));
          setChartData([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedMonth, refreshTick]);

  const hasReadings = chartData.some((day) => day.readingCount > 0);

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-teal-600 uppercase">
            Trends
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            Monthly Glucose Trend
          </h2>
          <p className="text-sm text-slate-500">{formatMonth(selectedMonth)}</p>
        </div>
        <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 sm:items-end">
          <span>Select month</span>
          <input
            type="month"
            aria-label="Select chart month"
            value={selectedMonth}
            max={currentMonth}
            onChange={(event) => {
              setLoading(true);
              setError('');
              setSelectedMonth(event.target.value);
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none sm:w-auto"
          />
        </label>
      </div>

      {loading ? (
        <div
          role="status"
          aria-label="Loading monthly glucose chart"
          className="h-[320px] animate-pulse rounded-xl bg-slate-100"
        />
      ) : error ? (
        <div className="flex h-[320px] flex-col items-center justify-center gap-3 text-center">
          <p role="alert" className="text-sm font-medium text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError('');
              setRefreshTick((tick) => tick + 1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Try again
          </button>
        </div>
      ) : !hasReadings ? (
        <div className="flex h-[320px] flex-col items-center justify-center rounded-xl bg-slate-50 px-5 text-center">
          <p className="font-semibold text-slate-700">No readings for {formatMonth(selectedMonth)}</p>
          <p className="mt-1 text-sm text-slate-500">
            Add glucose readings to see your monthly trends here.
          </p>
        </div>
      ) : (
        <div className="h-[320px] w-full min-w-0 sm:h-[360px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="date"
                tickFormatter={(date) => date.slice(8)}
                tick={{ fontSize: 11, fill: '#64748B' }}
                minTickGap={12}
              />
              <YAxis
                width={44}
                tick={{ fontSize: 11, fill: '#64748B' }}
                label={{ value: 'mg/dL', angle: -90, position: 'insideLeft', fill: '#64748B' }}
              />
              <Tooltip
                labelFormatter={(date) =>
                  new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, {
                    timeZone: 'UTC',
                  })
                }
                formatter={(value, name) => [`${value} mg/dL`, name]}
              />
              <Legend verticalAlign="bottom" height={32} />
              {SERIES.map((series) => (
                <Line
                  key={series.key}
                  type="monotone"
                  dataKey={series.key}
                  name={series.name}
                  stroke={series.color}
                  strokeWidth={2}
                  dot={{ r: 3, fill: series.color, strokeWidth: 1 }}
                  activeDot={{ r: 4 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default MonthlyGlucoseChart;
