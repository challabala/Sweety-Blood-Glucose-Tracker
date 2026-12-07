const { describe, it, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const request = require('supertest');

process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'test_only_jwt_secret_key_for_sweety';
process.env.NODE_ENV = 'test';

const app = require('../src/app');
const prisma = require('../src/config/prisma');
const {
  getReportDateRanges,
  roundToOneDecimal,
  getMonthlyTrendData,
} = require('../src/utils/reportHelpers');
const { getTodayCalendarDate } = require('../src/validators/reading.validator');

const usersById = new Map();
const readingsById = new Map();
const originalUserDelegate = prisma.user;
const originalReadingDelegate = prisma.reading;
const originalTransaction = prisma.$transaction.bind(prisma);

let aggregateCallCount = 0;
let findManyWhereSnapshots = [];

function applySelect(record, select) {
  if (!select) return { ...record };
  const result = {};
  for (const [key, enabled] of Object.entries(select)) {
    if (enabled && key in record) {
      result[key] = record[key];
    }
  }
  return result;
}

function matchesWhere(reading, where = {}) {
  if (where.userId && reading.userId !== where.userId) return false;
  if (where.slot && reading.slot !== where.slot) return false;

  if (where.readingDate) {
    const time = reading.readingDate.getTime();
    if (where.readingDate instanceof Date) {
      if (time !== where.readingDate.getTime()) return false;
    } else {
      if (where.readingDate.gte && time < where.readingDate.gte.getTime()) {
        return false;
      }
      if (where.readingDate.lt && time >= where.readingDate.lt.getTime()) {
        return false;
      }
      if (where.readingDate.lte && time > where.readingDate.lte.getTime()) {
        return false;
      }
    }
  }

  return true;
}

prisma.user = {
  async findUnique({ where, select }) {
    for (const user of usersById.values()) {
      if (where.id && user.id === where.id) return applySelect(user, select);
      if (where.email && user.email === where.email) {
        return applySelect(user, select);
      }
    }
    return null;
  },
  async create({ data, select }) {
    const created = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email,
      password: data.password,
      createdAt: new Date(),
    };
    usersById.set(created.id, created);
    return applySelect(created, select);
  },
};

prisma.reading = {
  async findMany({ where }) {
    findManyWhereSnapshots.push(where);
    const matches = [];
    for (const reading of readingsById.values()) {
      if (matchesWhere(reading, where)) {
        matches.push({ ...reading });
      }
    }
    return matches;
  },

  async aggregate({ where }) {
    aggregateCallCount += 1;
    const values = [];
    for (const reading of readingsById.values()) {
      if (matchesWhere(reading, where)) {
        values.push(reading.value);
      }
    }

    if (values.length === 0) {
      return {
        _count: { _all: 0 },
        _min: { value: null },
        _max: { value: null },
        _avg: { value: null },
      };
    }

    const sum = values.reduce((acc, v) => acc + v, 0);
    return {
      _count: { _all: values.length },
      _min: { value: Math.min(...values) },
      _max: { value: Math.max(...values) },
      _avg: { value: sum / values.length },
    };
  },
};

after(async () => {
  prisma.user = originalUserDelegate;
  prisma.reading = originalReadingDelegate;
  prisma.$transaction = originalTransaction;
  await prisma.$disconnect();
});

beforeEach(() => {
  usersById.clear();
  readingsById.clear();
  aggregateCallCount = 0;
  findManyWhereSnapshots = [];
});

async function registerAgent(email, name = 'Test User') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
  });
  assert.equal(res.status, 201);
  return { agent, user: res.body.user };
}

function seedReading(userId, dateString, slot, value) {
  const [year, month, day] = dateString.split('-').map(Number);
  const id = crypto.randomUUID();
  const now = new Date();
  readingsById.set(id, {
    id,
    userId,
    readingDate: new Date(Date.UTC(year, month - 1, day)),
    slot,
    value,
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

describe('Report Helpers (Unit)', () => {
  it('computes daily, month-to-date, and previous-month ranges accurately', () => {
    const ranges = getReportDateRanges('2026-10-15');
    assert.equal(ranges.daily.startDate, '2026-10-15');
    assert.equal(ranges.daily.endDate, '2026-10-15');
    assert.equal(ranges.monthToDate.startDate, '2026-10-01');
    assert.equal(ranges.monthToDate.endDate, '2026-10-15');
    assert.equal(ranges.previousMonth.startDate, '2026-09-01');
    assert.equal(ranges.previousMonth.endDate, '2026-09-30');
  });

  it('handles January to previous-year December transition and leap February', () => {
    const janTransition = getReportDateRanges('2026-01-10');
    assert.equal(janTransition.monthToDate.startDate, '2026-01-01');
    assert.equal(janTransition.monthToDate.endDate, '2026-01-10');
    assert.equal(janTransition.previousMonth.startDate, '2025-12-01');
    assert.equal(janTransition.previousMonth.endDate, '2025-12-31');

    const leapMarch = getReportDateRanges('2024-03-05');
    assert.equal(leapMarch.previousMonth.startDate, '2024-02-01');
    assert.equal(leapMarch.previousMonth.endDate, '2024-02-29');

    const nonLeapMarch = getReportDateRanges('2025-03-05');
    assert.equal(nonLeapMarch.previousMonth.startDate, '2025-02-01');
    assert.equal(nonLeapMarch.previousMonth.endDate, '2025-02-28');
  });

  it('rounds averages to one decimal place', () => {
    assert.equal(roundToOneDecimal(100.3333), 100.3);
    assert.equal(roundToOneDecimal(115.5), 115.5);
    assert.equal(roundToOneDecimal(120), 120);
    assert.equal(roundToOneDecimal(null), null);
  });

  it('creates a calendar day for every date including leap day and null slots', () => {
    const result = getMonthlyTrendData(2024, 2, [
      { readingDate: new Date('2024-02-29T00:00:00Z'), slot: 'MORNING', value: 95 },
    ]);
    assert.equal(result.length, 29);
    assert.equal(result[28].date, '2024-02-29');
    assert.equal(result[28].morning, 95);
    assert.equal(result[28].afterLunch, null);
    assert.equal(result[28].readingCount, 1);
  });
});

describe('Monthly trend API', () => {
  it('requires authentication and validates month format and future dates', async () => {
    assert.equal((await request(app).get('/api/reports/monthly-trend?month=2026-01')).status, 401);
    const { agent } = await registerAgent('monthly-validation@example.com');
    assert.equal((await agent.get('/api/reports/monthly-trend?month=2026-13')).status, 400);
    assert.equal((await agent.get('/api/reports/monthly-trend?month=2026-2')).status, 400);
    const future = new Date();
    future.setUTCMonth(future.getUTCMonth() + 1);
    const futureMonth = `${future.getUTCFullYear()}-${String(future.getUTCMonth() + 1).padStart(2, '0')}`;
    assert.equal((await agent.get(`/api/reports/monthly-trend?month=${futureMonth}`)).status, 400);
  });

  it('returns daily slot values, nulls and counts for only the authenticated user', async () => {
    const { agent, user } = await registerAgent('monthly-data@example.com');
    const { user: other } = await registerAgent('monthly-other@example.com');
    seedReading(user.id, '2026-12-01', 'MORNING', 95);
    seedReading(user.id, '2026-12-01', 'AFTER_BREAKFAST', 140);
    seedReading(user.id, '2026-12-01', 'AFTER_LUNCH', 180);
    seedReading(user.id, '2026-12-01', 'AFTER_DINNER', 115);
    seedReading(user.id, '2026-12-02', 'MORNING', 100);
    seedReading(other.id, '2026-12-02', 'AFTER_LUNCH', 500);

    const res = await agent.get('/api/reports/monthly-trend?month=2026-12');
    assert.equal(res.status, 200);
    assert.equal(res.body.month, '2026-12');
    assert.equal(res.body.data.length, 31);
    assert.deepEqual(res.body.data[0], {
      date: '2026-12-01', morning: 95, afterBreakfast: 140,
      afterLunch: 180, afterDinner: 115, readingCount: 4,
    });
    assert.deepEqual(res.body.data[1], {
      date: '2026-12-02', morning: 100, afterBreakfast: null,
      afterLunch: null, afterDinner: null, readingCount: 1,
    });
    assert.equal(res.body.data[2].readingCount, 0);
  });

  it('handles empty months and December to January boundaries', async () => {
    const { agent, user } = await registerAgent('monthly-empty@example.com');
    seedReading(user.id, '2025-12-31', 'AFTER_DINNER', 125);
    seedReading(user.id, '2026-01-01', 'MORNING', 90);
    const dec = await agent.get('/api/reports/monthly-trend?month=2025-12');
    const jan = await agent.get('/api/reports/monthly-trend?month=2026-01');
    assert.equal(dec.body.data.length, 31);
    assert.equal(dec.body.data[30].afterDinner, 125);
    assert.equal(jan.body.data.length, 31);
    assert.equal(jan.body.data[0].morning, 90);
    assert.equal(jan.body.data[1].readingCount, 0);
  });
});

describe('Reports API (GET /api/reports)', () => {
  it('rejects unauthenticated requests and future or invalid dates', async () => {
    assert.equal((await request(app).get('/api/reports?date=2026-10-15')).status, 401);

    const { agent } = await registerAgent('datecheck@example.com');

    const d = new Date();
    d.setDate(d.getDate() + 1);
    const tomorrow = getTodayCalendarDate(d);

    const futureRes = await agent.get(`/api/reports?date=${tomorrow}`);
    assert.equal(futureRes.status, 400);
    assert.equal(futureRes.body.error, 'Date cannot be in the future.');

    const invalidRes = await agent.get('/api/reports?date=2026-02-30');
    assert.equal(invalidRes.status, 400);
    assert.match(invalidRes.body.error, /valid calendar date/i);
  });

  it('returns empty reports with zero count, null stats, and friendly UI messages', async () => {
    const { agent } = await registerAgent('empty@example.com');

    const res = await agent.get('/api/reports?date=2026-10-15');
    assert.equal(res.status, 200);
    assert.equal(res.body.selectedDate, '2026-10-15');

    assert.deepEqual(res.body.daily, {
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      count: 0,
      min: null,
      max: null,
      average: null,
      message: 'No readings recorded for this date.',
      readings: [],
    });

    assert.deepEqual(res.body.monthToDate, {
      startDate: '2026-10-01',
      endDate: '2026-10-15',
      count: 0,
      min: null,
      max: null,
      average: null,
      message: 'No readings recorded for this month so far.',
    });

    assert.deepEqual(res.body.previousMonth, {
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      count: 0,
      min: null,
      max: null,
      average: null,
      message: 'No readings recorded for the previous month.',
    });
  });

  it('calculates normal stats, enforces MTD and previous-month boundaries, and uses DB aggregation', async () => {
    const { agent, user } = await registerAgent('stats@example.com');

    // Out-of-range (2 months ago) -> excluded from all 3 reports
    seedReading(user.id, '2026-08-31', 'MORNING', 400);

    // Previous month (September 2026): 2026-09-01 and 2026-09-30
    seedReading(user.id, '2026-09-01', 'MORNING', 90);
    seedReading(user.id, '2026-09-30', 'AFTER_DINNER', 151);

    // Month-to-date (2026-10-01 .. 2026-10-15)
    seedReading(user.id, '2026-10-01', 'MORNING', 88);
    // Selected day (2026-10-15): insert in non-slot order to verify slot ordering
    seedReading(user.id, '2026-10-15', 'AFTER_LUNCH', 140);
    seedReading(user.id, '2026-10-15', 'MORNING', 100);
    seedReading(user.id, '2026-10-15', 'AFTER_BREAKFAST', 121);

    // Later in October (after selectedDate 2026-10-15) -> excluded from MTD
    seedReading(user.id, '2026-10-16', 'MORNING', 500);

    const res = await agent.get('/api/reports?date=2026-10-15');
    assert.equal(res.status, 200);

    // Daily: 100, 121, 140 => sum=361, avg=120.333... -> 120.3
    assert.equal(res.body.daily.startDate, '2026-10-15');
    assert.equal(res.body.daily.endDate, '2026-10-15');
    assert.equal(res.body.daily.count, 3);
    assert.equal(res.body.daily.min, 100);
    assert.equal(res.body.daily.max, 140);
    assert.equal(res.body.daily.average, 120.3);
    assert.equal(res.body.daily.message, null);
    assert.deepEqual(
      res.body.daily.readings.map((r) => ({
        readingDate: r.readingDate,
        slot: r.slot,
        value: r.value,
      })),
      [
        { readingDate: '2026-10-15', slot: 'MORNING', value: 100 },
        { readingDate: '2026-10-15', slot: 'AFTER_BREAKFAST', value: 121 },
        { readingDate: '2026-10-15', slot: 'AFTER_LUNCH', value: 140 },
      ]
    );

    // MTD (Oct 1..15): 88, 100, 121, 140 => sum=449, avg=112.25 -> 112.3
    assert.equal(res.body.monthToDate.startDate, '2026-10-01');
    assert.equal(res.body.monthToDate.endDate, '2026-10-15');
    assert.equal(res.body.monthToDate.count, 4);
    assert.equal(res.body.monthToDate.min, 88);
    assert.equal(res.body.monthToDate.max, 140);
    assert.equal(res.body.monthToDate.average, 112.3);
    assert.equal(res.body.monthToDate.message, null);

    // Previous month (Sep 1..30): 90, 151 => sum=241, avg=120.5
    assert.equal(res.body.previousMonth.startDate, '2026-09-01');
    assert.equal(res.body.previousMonth.endDate, '2026-09-30');
    assert.equal(res.body.previousMonth.count, 2);
    assert.equal(res.body.previousMonth.min, 90);
    assert.equal(res.body.previousMonth.max, 151);
    assert.equal(res.body.previousMonth.average, 120.5);
    assert.equal(res.body.previousMonth.message, null);

    // Confirm aggregation was used for all 3 reports and findMany only queried the daily date
    assert.equal(aggregateCallCount, 3);
    assert.equal(findManyWhereSnapshots.length, 1);
    assert.equal(
      findManyWhereSnapshots[0].readingDate.toISOString(),
      '2026-10-15T00:00:00.000Z'
    );
  });

  it('handles December to January year transition correctly', async () => {
    const { agent, user } = await registerAgent('newyear@example.com');

    // November 2025 -> excluded
    seedReading(user.id, '2025-11-30', 'MORNING', 300);

    // December 2025 -> previousMonth for Jan 2026
    seedReading(user.id, '2025-12-01', 'MORNING', 95);
    seedReading(user.id, '2025-12-31', 'AFTER_DINNER', 145);

    // January 2026 -> MTD & daily
    seedReading(user.id, '2026-01-01', 'MORNING', 102);
    seedReading(user.id, '2026-01-15', 'AFTER_LUNCH', 132);

    const res = await agent.get('/api/reports?date=2026-01-15');
    assert.equal(res.status, 200);

    assert.equal(res.body.daily.count, 1);
    assert.equal(res.body.daily.average, 132);

    assert.equal(res.body.monthToDate.startDate, '2026-01-01');
    assert.equal(res.body.monthToDate.endDate, '2026-01-15');
    assert.equal(res.body.monthToDate.count, 2);
    assert.equal(res.body.monthToDate.min, 102);
    assert.equal(res.body.monthToDate.max, 132);
    assert.equal(res.body.monthToDate.average, 117);

    assert.equal(res.body.previousMonth.startDate, '2025-12-01');
    assert.equal(res.body.previousMonth.endDate, '2025-12-31');
    assert.equal(res.body.previousMonth.count, 2);
    assert.equal(res.body.previousMonth.min, 95);
    assert.equal(res.body.previousMonth.max, 145);
    assert.equal(res.body.previousMonth.average, 120);
  });

  it('isolates report data strictly per authenticated user', async () => {
    const { agent: aliceAgent, user: alice } = await registerAgent(
      'alice.reports@example.com',
      'Alice'
    );
    const { agent: bobAgent, user: bob } = await registerAgent(
      'bob.reports@example.com',
      'Bob'
    );

    seedReading(alice.id, '2026-10-15', 'MORNING', 250);
    seedReading(alice.id, '2026-09-20', 'AFTER_LUNCH', 260);
    seedReading(bob.id, '2026-10-15', 'MORNING', 92);

    const bobRes = await bobAgent.get('/api/reports?date=2026-10-15');
    assert.equal(bobRes.status, 200);
    assert.equal(bobRes.body.daily.count, 1);
    assert.equal(bobRes.body.daily.max, 92);
    assert.equal(bobRes.body.monthToDate.count, 1);
    assert.equal(bobRes.body.previousMonth.count, 0);
    assert.equal(bobRes.body.previousMonth.min, null);

    const aliceRes = await aliceAgent.get('/api/reports?date=2026-10-15');
    assert.equal(aliceRes.status, 200);
    assert.equal(aliceRes.body.daily.count, 1);
    assert.equal(aliceRes.body.daily.max, 250);
    assert.equal(aliceRes.body.previousMonth.count, 1);
    assert.equal(aliceRes.body.previousMonth.max, 260);
  });
});
