const ALLOWED_SLOTS = [
  'MORNING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
];

const SLOT_DUPLICATE_MESSAGES = {
  MORNING: 'You already have a Morning reading for this date.',
  AFTER_BREAKFAST: 'You already have an After breakfast reading for this date.',
  AFTER_LUNCH: 'You already have an After lunch reading for this date.',
  AFTER_DINNER: 'You already have an After dinner reading for this date.',
};

const DAILY_READING_LIMIT = 4;
const DAILY_LIMIT_ERROR = 'You can add only 4 readings per day.';
const MIN_GLUCOSE_VALUE = 40;
const MAX_GLUCOSE_VALUE = 600;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const INTEGER_REGEX = /^-?\d+$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getTodayCalendarDate(now = new Date()) {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatReadingDate(dateValue) {
  if (dateValue instanceof Date) {
    return dateValue.toISOString().slice(0, 10);
  }
  return String(dateValue).slice(0, 10);
}

function parseCalendarDate(rawDate, options = {}) {
  const { allowFuture = false, todayStr = getTodayCalendarDate() } = options;

  if (typeof rawDate !== 'string' || !DATE_REGEX.test(rawDate.trim())) {
    return { error: 'Please enter a valid date in YYYY-MM-DD format.' };
  }

  const dateString = rawDate.trim();
  const [year, month, day] = dateString.split('-').map(Number);

  // Store as UTC midnight so PostgreSQL DATE receives the exact calendar date without timezone drift
  const dateObject = new Date(Date.UTC(year, month - 1, day));
  const isValidCalendarDate =
    dateObject.getUTCFullYear() === year &&
    dateObject.getUTCMonth() === month - 1 &&
    dateObject.getUTCDate() === day;

  if (!isValidCalendarDate) {
    return { error: 'Please enter a valid calendar date.' };
  }

  if (!allowFuture && dateString > todayStr) {
    return { error: 'Date cannot be in the future.' };
  }

  return { dateString, dateObject };
}

function validateGlucoseValue(rawValue) {
  if (
    rawValue === undefined ||
    rawValue === null ||
    (typeof rawValue === 'string' && rawValue.trim() === '')
  ) {
    return { error: 'Please enter a glucose value.' };
  }

  let numericValue;
  if (typeof rawValue === 'number') {
    if (!Number.isInteger(rawValue)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = rawValue;
  } else if (typeof rawValue === 'string') {
    const trimmed = rawValue.trim();
    if (!INTEGER_REGEX.test(trimmed)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
    numericValue = Number(trimmed);
    if (!Number.isSafeInteger(numericValue)) {
      return { error: 'Value must be between 40 and 600 mg/dl.' };
    }
  } else {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  if (numericValue < MIN_GLUCOSE_VALUE || numericValue > MAX_GLUCOSE_VALUE) {
    return { error: 'Value must be between 40 and 600 mg/dl.' };
  }

  return { value: numericValue };
}

function validateSlot(rawSlot) {
  if (typeof rawSlot !== 'string' || !ALLOWED_SLOTS.includes(rawSlot.trim())) {
    return {
      error:
        'Please select a valid reading slot (MORNING, AFTER_BREAKFAST, AFTER_LUNCH, AFTER_DINNER).',
    };
  }
  return { slot: rawSlot.trim() };
}

function validateReadingInput(body = {}, options = {}) {
  const valueResult = validateGlucoseValue(body.value);
  if (valueResult.error) {
    return { error: valueResult.error };
  }

  const slotResult = validateSlot(body.slot);
  if (slotResult.error) {
    return { error: slotResult.error };
  }

  const dateResult = parseCalendarDate(body.readingDate, options);
  if (dateResult.error) {
    return { error: dateResult.error };
  }

  return {
    data: {
      readingDate: dateResult.dateObject,
      readingDateString: dateResult.dateString,
      slot: slotResult.slot,
      value: valueResult.value,
    },
  };
}

function getDuplicateSlotMessage(slot) {
  return (
    SLOT_DUPLICATE_MESSAGES[slot] ||
    'You already have a reading for this slot on this date.'
  );
}

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

module.exports = {
  ALLOWED_SLOTS,
  DAILY_READING_LIMIT,
  DAILY_LIMIT_ERROR,
  MIN_GLUCOSE_VALUE,
  MAX_GLUCOSE_VALUE,
  getTodayCalendarDate,
  formatReadingDate,
  parseCalendarDate,
  validateGlucoseValue,
  validateSlot,
  validateReadingInput,
  getDuplicateSlotMessage,
  isValidUuid,
};
