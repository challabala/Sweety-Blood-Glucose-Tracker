import dayjs from 'dayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

function CalendarDatePicker({
  id,
  value,
  onChange,
  label,
  ariaLabel,
  ariaDescribedBy,
  error = false,
  disabled = false,
  disableFuture = true,
  className = '',
}) {
  const parsedValue = value ? dayjs(value, 'YYYY-MM-DD') : null;
  const safeValue = parsedValue && parsedValue.isValid() ? parsedValue : null;

  return (
    <div className={className}>
      <DatePicker
        label={label}
        value={safeValue}
        disabled={disabled}
        disableFuture={disableFuture}
        format="YYYY-MM-DD"
        onChange={(nextValue) => {
          if (!nextValue) {
            onChange('');
            return;
          }
          if (nextValue.isValid()) {
            onChange(nextValue.format('YYYY-MM-DD'));
          }
        }}
        slotProps={{
          textField: {
            id,
            size: 'small',
            fullWidth: true,
            error: Boolean(error),
            inputProps: {
              'aria-label': ariaLabel || label || 'Select date',
              'aria-describedby': ariaDescribedBy,
            },
          },
          field: {
            clearable: false,
          },
        }}
      />
    </div>
  );
}

export default CalendarDatePicker;
