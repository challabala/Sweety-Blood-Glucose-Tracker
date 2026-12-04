const prisma = require('../config/prisma');
const {
  getTodayCalendarDate,
  parseCalendarDate,
} = require('../validators/reading.validator');
const {
  getReportDateRanges,
  formatAggregateReport,
  sortDailyReadingsBySlot,
} = require('../utils/reportHelpers');

const EMPTY_MESSAGES = {
  daily: 'No readings recorded for this date.',
  monthToDate: 'No readings recorded for this month so far.',
  previousMonth: 'No readings recorded for the previous month.',
};

function aggregateReadingsInRange(userId, startUtc, endUtc) {
  return prisma.reading.aggregate({
    where: {
      userId,
      readingDate: {
        gte: startUtc,
        lte: endUtc,
      },
    },
    _count: { _all: true },
    _min: { value: true },
    _max: { value: true },
    _avg: { value: true },
  });
}

async function getReports(req, res, next) {
  try {
    const rawDate =
      req.query.date !== undefined ? req.query.date : getTodayCalendarDate();

    const parsedDate = parseCalendarDate(rawDate);
    if (parsedDate.error) {
      return res.status(400).json({ error: parsedDate.error });
    }

    const userId = req.user.id;
    const ranges = getReportDateRanges(parsedDate.dateString);

    const [dailyReadings, dailyAgg, mtdAgg, prevMonthAgg] = await Promise.all([
      prisma.reading.findMany({
        where: {
          userId,
          readingDate: ranges.daily.startUtc,
        },
        orderBy: [{ slot: 'asc' }],
      }),
      aggregateReadingsInRange(
        userId,
        ranges.daily.startUtc,
        ranges.daily.endUtc
      ),
      aggregateReadingsInRange(
        userId,
        ranges.monthToDate.startUtc,
        ranges.monthToDate.endUtc
      ),
      aggregateReadingsInRange(
        userId,
        ranges.previousMonth.startUtc,
        ranges.previousMonth.endUtc
      ),
    ]);

    const dailyReport = {
      ...formatAggregateReport(ranges.daily, dailyAgg, EMPTY_MESSAGES.daily),
      readings: sortDailyReadingsBySlot(dailyReadings),
    };

    const monthToDateReport = formatAggregateReport(
      ranges.monthToDate,
      mtdAgg,
      EMPTY_MESSAGES.monthToDate
    );

    const previousMonthReport = formatAggregateReport(
      ranges.previousMonth,
      prevMonthAgg,
      EMPTY_MESSAGES.previousMonth
    );

    return res.status(200).json({
      selectedDate: ranges.selectedDate,
      daily: dailyReport,
      monthToDate: monthToDateReport,
      previousMonth: previousMonthReport,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getReports,
};
