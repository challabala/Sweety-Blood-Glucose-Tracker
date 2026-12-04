import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getApiErrorMessage } from '../api/axios';
import {
  createReading,
  fetchReadingById,
  updateReading,
} from '../api/readings.api';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import ReadingForm from '../components/ReadingForm';
import { getTodayDateString } from '../utils/readings';

function ReadingFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialDate = searchParams.get('date') || getTodayDateString();
  const defaultValues = useMemo(
    () => ({
      readingDate: initialDate,
      slot: 'MORNING',
      value: '',
    }),
    [initialDate]
  );

  const [fetchedValues, setFetchedValues] = useState(null);
  const [loadingReading, setLoadingReading] = useState(isEditMode);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEditMode) return;

    let active = true;

    fetchReadingById(id)
      .then((data) => {
        if (active) {
          setFetchedValues({
            readingDate: data.reading.readingDate,
            slot: data.reading.slot,
            value: data.reading.value,
          });
          setLoadError('');
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(getApiErrorMessage(err, 'Unable to load reading.'));
        }
      })
      .finally(() => {
        if (active) {
          setLoadingReading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  async function handleSubmit(payload) {
    setSubmitError('');
    setSubmitting(true);

    try {
      if (isEditMode) {
        await updateReading(id, payload);
        navigate('/history', {
          replace: true,
          state: { successMessage: 'Reading updated successfully.' },
        });
      } else {
        await createReading(payload);
        navigate('/dashboard', {
          replace: true,
          state: {
            selectedDate: payload.readingDate,
            successMessage: 'Reading added successfully.',
          },
        });
      }
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, 'Unable to save reading.'));
    } finally {
      setSubmitting(false);
    }
  }

  const formInitialValues = isEditMode ? fetchedValues : defaultValues;

  return (
    <main className="mx-auto max-w-xl px-4 py-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <p className="text-xs font-semibold tracking-wider text-teal-600 uppercase">
          {isEditMode ? 'Update Entry' : 'New Entry'}
        </p>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">
          {isEditMode ? 'Edit Glucose Reading' : 'Add Glucose Reading'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEditMode
            ? 'Modify the date, time slot, or glucose measurement.'
            : 'Record your blood glucose value for a daily meal slot.'}
        </p>

        <div className="mt-6">
          {loadingReading ? (
            <LoadingSpinner label="Loading reading details..." />
          ) : loadError ? (
            <div className="space-y-4">
              <AlertBanner variant="error" message={loadError} />
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Go Back
              </button>
            </div>
          ) : (
            <ReadingForm
              key={isEditMode ? id : initialDate}
              initialValues={formInitialValues}
              submitLabel={isEditMode ? 'Update Reading' : 'Save Reading'}
              submitting={submitting}
              error={submitError}
              onSubmit={handleSubmit}
              onCancel={() => navigate(-1)}
            />
          )}
        </div>
      </section>
    </main>
  );
}

export default ReadingFormPage;
