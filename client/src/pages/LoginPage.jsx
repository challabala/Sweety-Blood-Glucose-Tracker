import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import CircularProgress from '@mui/material/CircularProgress';
import { Activity, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { getApiErrorMessage } from '@/api/axios';
import LoadingSpinner from '@/components/LoadingSpinner';
import PasswordInput from '@/components/PasswordInput';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/useAuth';

function LoginPage() {
  const { user, checkingAuth, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (checkingAuth) {
    return <LoadingSpinner label="Checking session..." />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  function validateForm() {
    const errors = {};
    if (!email.trim()) {
      errors.email = 'Please enter your email address.';
    }
    if (!password) {
      errors.password = 'Please enter your password.';
    }
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    setFormError('');
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error('Please fill in all required fields.', { id: 'auth-error' });
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      await login({ email, password });
      toast.success('Login successful. Welcome back!', { id: 'auth-success' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const message = getApiErrorMessage(err, 'Invalid email or password.');
      setFormError(message);
      toast.error(message, { id: 'auth-error' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4.25rem)] w-full max-w-md items-center px-4 py-8 sm:py-12">
      <Card className="w-full">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#2563EB] uppercase">
            <Activity className="h-4 w-4" aria-hidden="true" />
            <span>Sweety Glucose Tracker</span>
          </div>
          <CardTitle className="text-2xl">Sign in to your account</CardTitle>
          <CardDescription>
            Access your daily blood glucose readings and monthly reports.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-[#DC2626]"
              >
                {formError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email Address</Label>
              <Input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                disabled={submitting}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={
                  fieldErrors.email ? 'login-email-error' : undefined
                }
              />
              {fieldErrors.email && (
                <p
                  id="login-email-error"
                  role="alert"
                  className="text-xs font-medium text-[#DC2626]"
                >
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <PasswordInput
                id="login-password"
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                disabled={submitting}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }
                }}
                error={fieldErrors.password}
                describedById={
                  fieldErrors.password ? 'login-password-error' : undefined
                }
              />
              {fieldErrors.password && (
                <p
                  id="login-password-error"
                  role="alert"
                  className="text-xs font-medium text-[#DC2626]"
                >
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting && (
                <CircularProgress size={16} thickness={5} color="inherit" />
              )}
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            </Button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
            <span>Protected with HTTP-only JWT authentication</span>
          </div>

          <p className="mt-4 text-center text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#2563EB] hover:underline focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:outline-none"
            >
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}

export default LoginPage;
