import { useEffect, useState } from 'react';
import api from '../api/axios';

function Home() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function checkHealth() {
      try {
        const response = await api.get('/health');
        if (isMounted) {
          setHealth(response.data);
          setError('');
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Unable to reach backend API');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    checkHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wider text-rose-600">
          Blood Glucose Tracker
        </p>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Welcome to Sweety
        </h1>
        <p className="mt-3 text-slate-600">
          Phase 1 starter workspace is configured with React, Vite, Tailwind CSS,
          React Router, and Axios.
        </p>

        <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5">
          <h2 className="text-sm font-semibold text-slate-800">
            Backend Health Check (GET /api/health)
          </h2>

          {loading && (
            <p className="mt-2 text-sm text-slate-500">Checking API status...</p>
          )}

          {!loading && error && (
            <p className="mt-2 text-sm font-medium text-red-600">
              Connection failed: {error}
            </p>
          )}

          {!loading && health && (
            <div className="mt-3 space-y-1 text-sm text-emerald-700">
              <p className="font-semibold">Status: {health.status}</p>
              <p>Service: {health.service}</p>
              <p className="text-xs text-slate-500">
                Timestamp: {health.timestamp}
              </p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default Home;
