import CircularProgress from '@mui/material/CircularProgress';

function LoadingSpinner({ label = 'Loading...', size = 24 }) {
  return (
    <div
      className="flex items-center justify-center gap-3 py-8 text-sm font-medium text-slate-600"
      role="status"
      aria-live="polite"
    >
      <CircularProgress size={size} thickness={4.5} color="primary" />
      <span>{label}</span>
    </div>
  );
}

export default LoadingSpinner;
