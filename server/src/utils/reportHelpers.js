const { ALLOWED_SLOTS, formatReadingDate } = require('../validators/reading.validator');

function formatDateParts(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function toUtcDate(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Computes pure UTC calendar date boundaries for daily, month-to-date,
 * and previous-month reports from a validated YYYY-MM-DD string.
 */
function getReportDateRanges(selectedDateStr) {
  const [year, month, day] = selectedDateStr.split('-').map(Number);

  const dailyStartStr = formatDateParts(year, month, day);
  const dailyUtc = toUtcDate(year, month, day);

  const mtdStartStr = formatDateParts(year, month, 1);
  const mtdStartUtc = toUtcDate(year, month, 1);

  // Handle January -> previous year's December transition cleanly
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const lastDayOfPrevMonth = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

  const prevMonthStartStr = formatDateParts(prevYear, prevMonth, 1);
  const prevMonthEndStr = formatDateParts(prevYear, prevMonth, lastDayOfPrevMonth);
  const prevMonthStartUtc = toUtcDate(prevYear, prevMonth, 1);
  const prevMonthEndUtc = toUtcDate(prevYear, prevMonth, lastDayOfPrevMonth);

  return {
    selectedDate: dailyStartStr,
    daily: {
      startDate: dailyStartStr,
      endDate: dailyStartStr,
      startUtc: dailyUtc,
      endUtc: dailyUtc,
    },
    monthToDate: {
      startDate: mtdStartStr,
      endDate: dailyStartStr,
      startUtc: mtdStartUtc,
      endUtc: dailyUtc,
    },
    previousMonth: {
      startDate: prevMonthStartStr,
      endDate: prevMonthEndStr,
      startUtc: prevMonthStartUtc,
      endUtc: prevMonthEndUtc,
    },
  };
}

function roundToOneDecimal(value) {
  if (value === null || value === undefined) return null;
  return Number(Number(value).toFixed(1));
}

function formatAggregateReport(range, aggregateResult, emptyMessage) {
  const count = aggregateResult?._count?._all ?? 0;

  if (count === 0) {
    return {
      startDate: range.startDate,
      endDate: range.endDate,
      count: 0,
      min: null,
      max: null,
      average: null,
      message: emptyMessage,
    };
  }

  return {
    startDate: range.startDate,
    endDate: range.endDate,
    count,
    min: aggregateResult._min.value,
    max: aggregateResult._max.value,
    average: roundToOneDecimal(aggregateResult._avg.value),
    message: null,
  };
}

function sortDailyReadingsBySlot(readings) {
  return [...readings]
    .sort((a, b) => ALLOWED_SLOTS.indexOf(a.slot) - ALLOWED_SLOTS.indexOf(b.slot))
    .map((reading) => ({
      id: reading.id,
      readingDate: formatReadingDate(reading.readingDate),
      slot: reading.slot,
      value: reading.value,
      createdAt: reading.createdAt,
      updatedAt: reading.updatedAt,
    }));
}

function getMonthlyTrendData(year, month, readings) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const byDate = new Map();
  for (const reading of readings) {
    const date = formatReadingDate(reading.readingDate);
    if (!byDate.has(date)) byDate.set(date, {});
    byDate.get(date)[reading.slot] = reading.value;
  }

  const slots = {
    MORNING: 'morning',
    AFTER_BREAKFAST: 'afterBreakfast',
    AFTER_LUNCH: 'afterLunch',
    AFTER_DINNER: 'afterDinner',
  };
  return Array.from({ length: daysInMonth }, (_, index) => {
    const date = `${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`;
    const values = byDate.get(date) || {};
    const point = { date, readingCount: Object.keys(values).length };
    for (const [slot, key] of Object.entries(slots)) {
      point[key] = values[slot] ?? null;
    }
    return point;
  });
}

module.exports = {
  getReportDateRanges,
  roundToOneDecimal,
  formatAggregateReport,
  sortDailyReadingsBySlot,
  getMonthlyTrendData,
};
