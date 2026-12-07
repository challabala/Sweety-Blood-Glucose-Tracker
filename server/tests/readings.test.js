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
  getTodayCalendarDate,
  parseCalendarDate,
  validateGlucoseValue,
  validateSlot,
  validateReadingInput,
} = require('../src/validators/reading.validator');

// In-memory Prisma delegates simulating PostgreSQL DATE, UUIDs, unique constraint, and serializable tx
const usersById = new Map();
const readingsById = new Map();
const originalUserDelegate = prisma.user;
const originalReadingDelegate = prisma.reading;
const originalTransaction = prisma.$transaction.bind(prisma);

let txQueue = Promise.resolve();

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

function sameUtcDate(a, b) {
  return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();
}

function matchesReadingWhere(reading, where = {}) {
  if (where.id) {
    if (typeof where.id === 'string' && reading.id !== where.id) return false;
    if (typeof where.id === 'object' && where.id.not && reading.id === where.id.not) {
      return false;
    }
  }
  if (where.userId && reading.userId !== where.userId) return false;
  if (where.slot && reading.slot !== where.slot) return false;
  if (where.readingDate && !sameUtcDate(reading.readingDate, where.readingDate)) {
    return false;
  }
  return true;
}

function createReadingDelegate() {
  return {
    async count({ where }) {
      let count = 0;
      for (const reading of readingsById.values()) {
        if (matchesReadingWhere(reading, where)) count += 1;
      }
      return count;
    },

    async findFirst({ where, select }) {
      for (const reading of readingsById.values()) {
        if (matchesReadingWhere(reading, where)) {
          return applySelect(reading, select);
        }
      }
      return null;
    },

    async findMany({ where, skip = 0, take = Number.MAX_SAFE_INTEGER, orderBy }) {
      const results = [];
      for (const reading of readingsById.values()) {
        if (matchesReadingWhere(reading, where)) {
          results.push({ ...reading });
        }
      }
      results.sort((a, b) => {
        const dateDiff = b.readingDate.getTime() - a.readingDate.getTime();
        if (dateDiff !== 0) return dateDiff;
        if (orderBy?.[1]?.slot) {
          return ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'].indexOf(a.slot) -
            ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'].indexOf(b.slot);
        }
        return b.createdAt.getTime() - a.createdAt.getTime();
      });
      return results.slice(skip, skip + take);
    },

    async create({ data }) {
      for (const existing of readingsById.values()) {
        if (
          existing.userId === data.userId &&
          sameUtcDate(existing.readingDate, data.readingDate) &&
          existing.slot === data.slot
        ) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          throw err;
        }
      }

      const now = new Date();
      const created = {
        id: crypto.randomUUID(),
        userId: data.userId,
        readingDate: data.readingDate,
        slot: data.slot,
        value: data.value,
        createdAt: now,
        updatedAt: now,
      };
      readingsById.set(created.id, created);
      return { ...created };
    },

    async update({ where, data }) {
      const existing = readingsById.get(where.id);
      if (!existing) {
        const err = new Error('Record not found');
        err.code = 'P2025';
        throw err;
      }

      const nextDate = data.readingDate ?? existing.readingDate;
      const nextSlot = data.slot ?? existing.slot;

      for (const other of readingsById.values()) {
        if (
          other.id !== existing.id &&
          other.userId === existing.userId &&
          sameUtcDate(other.readingDate, nextDate) &&
          other.slot === nextSlot
        ) {
          const err = new Error('Unique constraint failed');
          err.code = 'P2002';
          throw err;
        }
      }

      const updated = {
        ...existing,
        readingDate: nextDate,
        slot: nextSlot,
        value: data.value ?? existing.value,
        updatedAt: new Date(),
      };
      readingsById.set(updated.id, updated);
      return { ...updated };
    },

    async delete({ where }) {
      const existing = readingsById.get(where.id);
      if (!existing) {
        const err = new Error('Record not found');
        err.code = 'P2025';
        throw err;
      }
      readingsById.delete(where.id);
      return { ...existing };
    },
  };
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

prisma.reading = createReadingDelegate();

prisma.$transaction = async (callback) => {
  const run = txQueue.then(() =>
    callback({
      reading: prisma.reading,
      user: prisma.user,
    })
  );
  txQueue = run.catch(() => {});
  return run;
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

function getPastDateString(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getTodayCalendarDate(d);
}

function getFutureDateString(daysAhead = 1) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return getTodayCalendarDate(d);
}

describe('Reading Validators (Unit)', () => {
  it('validates required glucose value', () => {
    assert.equal(validateGlucoseValue(undefined).error, 'Please enter a glucose value.');
    assert.equal(validateGlucoseValue(null).error, 'Please enter a glucose value.');
    assert.equal(validateGlucoseValue('').error, 'Please enter a glucose value.');
    assert.equal(validateGlucoseValue('   ').error, 'Please enter a glucose value.');
  });

  it('validates glucose integer range 40..600', () => {
    assert.equal(validateGlucoseValue(39).error, 'Value must be between 40 and 600 mg/dl.');
    assert.equal(validateGlucoseValue(601).error, 'Value must be between 40 and 600 mg/dl.');
    assert.equal(validateGlucoseValue(120.5).error, 'Value must be between 40 and 600 mg/dl.');
    assert.equal(validateGlucoseValue('abc').error, 'Value must be between 40 and 600 mg/dl.');
    assert.equal(validateGlucoseValue(40).value, 40);
    assert.equal(validateGlucoseValue(600).value, 600);
    assert.equal(validateGlucoseValue('115').value, 115);
  });

  it('validates calendar dates strictly and blocks future dates', () => {
    const invalidFeb = parseCalendarDate('2025-02-29', { todayStr: '2026-12-04' });
    assert.match(invalidFeb.error, /valid calendar date/i);

    const invalidMonth = parseCalendarDate('2026-13-01', { todayStr: '2026-12-04' });
    assert.match(invalidMonth.error, /valid calendar date/i);

    const future = parseCalendarDate('2026-12-05', { todayStr: '2026-12-04' });
    assert.equal(future.error, 'Date cannot be in the future.');

    const valid = parseCalendarDate('2026-12-04', { todayStr: '2026-12-04' });
    assert.equal(valid.dateString, '2026-12-04');
    assert.equal(valid.dateObject.toISOString(), '2026-12-04T00:00:00.000Z');
  });

  it('validates allowed slots and full payload', () => {
    assert.ok(validateSlot('INVALID_SLOT').error);
    assert.equal(validateSlot('AFTER_LUNCH').slot, 'AFTER_LUNCH');

    const result = validateReadingInput(
      {
        readingDate: '2026-12-03',
        slot: 'MORNING',
        value: 98,
      },
      { todayStr: '2026-12-04' }
    );
    assert.equal(result.error, undefined);
    assert.equal(result.data.value, 98);
    assert.equal(result.data.slot, 'MORNING');
    assert.equal(result.data.readingDateString, '2026-12-03');
  });
});

describe('Readings API (/api/readings)', () => {
  it('rejects unauthenticated requests across all endpoints', async () => {
    const fakeId = crypto.randomUUID();
    assert.equal((await request(app).post('/api/readings').send({})).status, 401);
    assert.equal((await request(app).get('/api/readings')).status, 401);
    assert.equal((await request(app).get(`/api/readings/${fakeId}`)).status, 401);
    assert.equal((await request(app).put(`/api/readings/${fakeId}`).send({})).status, 401);
    assert.equal((await request(app).delete(`/api/readings/${fakeId}`)).status, 401);
  });

  it('enforces all 5 business validation rules on POST', async () => {
    const { agent } = await registerAgent('validator@example.com');
    const today = getTodayCalendarDate();
    const tomorrow = getFutureDateString(1);

    // 1. Value required
    const missingVal = await agent.post('/api/readings').send({
      readingDate: today,
      slot: 'MORNING',
    });
    assert.equal(missingVal.status, 400);
    assert.equal(missingVal.body.error, 'Please enter a glucose value.');

    // 2. Value integer between 40 and 600
    const lowVal = await agent.post('/api/readings').send({
      readingDate: today,
      slot: 'MORNING',
      value: 35,
    });
    assert.equal(lowVal.status, 400);
    assert.equal(lowVal.body.error, 'Value must be between 40 and 600 mg/dl.');

    const highVal = await agent.post('/api/readings').send({
      readingDate: today,
      slot: 'MORNING',
      value: 605,
    });
    assert.equal(highVal.status, 400);
    assert.equal(highVal.body.error, 'Value must be between 40 and 600 mg/dl.');

    // 5. Future date rejected
    const futureRes = await agent.post('/api/readings').send({
      readingDate: tomorrow,
      slot: 'MORNING',
      value: 110,
    });
    assert.equal(futureRes.status, 400);
    assert.equal(futureRes.body.error, 'Date cannot be in the future.');

    // 3. Duplicate slot per date per user
    const firstLunch = await agent.post('/api/readings').send({
      readingDate: today,
      slot: 'AFTER_LUNCH',
      value: 135,
    });
    assert.equal(firstLunch.status, 201);

    const dupLunch = await agent.post('/api/readings').send({
      readingDate: today,
      slot: 'AFTER_LUNCH',
      value: 140,
    });
    assert.equal(dupLunch.status, 409);
    assert.equal(
      dupLunch.body.error,
      'You already have an After lunch reading for this date.'
    );

    // 4. Max 4 readings per date per user
    assert.equal(
      (
        await agent.post('/api/readings').send({
          readingDate: today,
          slot: 'MORNING',
          value: 95,
        })
      ).status,
      201
    );
    assert.equal(
      (
        await agent.post('/api/readings').send({
          readingDate: today,
          slot: 'AFTER_BREAKFAST',
          value: 125,
        })
      ).status,
      201
    );
    assert.equal(
      (
        await agent.post('/api/readings').send({
          readingDate: today,
          slot: 'AFTER_DINNER',
          value: 130,
        })
      ).status,
      201
    );

    const fifthReading = await agent.post('/api/readings').send({
      readingDate: today,
      slot: 'MORNING',
      value: 100,
    });
    assert.equal(fifthReading.status, 400);
    assert.equal(fifthReading.body.error, 'You can add only 4 readings per day.');
  });

  it('supports full CRUD, ignores spoofed userId, and preserves calendar date', async () => {
    const { agent, user } = await registerAgent('crud@example.com');
    const dateStr = getPastDateString(1);
    const spoofedUserId = crypto.randomUUID();

    // Create (with spoofed userId in body)
    const createRes = await agent.post('/api/readings').send({
      userId: spoofedUserId,
      readingDate: dateStr,
      slot: 'MORNING',
      value: 96,
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.reading.userId, user.id);
    assert.equal(createRes.body.reading.readingDate, dateStr);
    assert.equal(createRes.body.reading.slot, 'MORNING');
    assert.equal(createRes.body.reading.value, 96);

    const readingId = createRes.body.reading.id;

    // List
    const listRes = await agent.get(`/api/readings?date=${dateStr}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.readings.length, 1);
    assert.equal(listRes.body.readings[0].id, readingId);

    // Get by ID
    const getRes = await agent.get(`/api/readings/${readingId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.reading.value, 96);

    // Update with validation
    const badUpdate = await agent.put(`/api/readings/${readingId}`).send({
      readingDate: dateStr,
      slot: 'MORNING',
      value: 20,
    });
    assert.equal(badUpdate.status, 400);
    assert.equal(badUpdate.body.error, 'Value must be between 40 and 600 mg/dl.');

    const updateRes = await agent.put(`/api/readings/${readingId}`).send({
      readingDate: dateStr,
      slot: 'AFTER_BREAKFAST',
      value: 128,
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.reading.slot, 'AFTER_BREAKFAST');
    assert.equal(updateRes.body.reading.value, 128);

    // Delete
    const deleteRes = await agent.delete(`/api/readings/${readingId}`);
    assert.equal(deleteRes.status, 200);

    const afterDelete = await agent.get(`/api/readings/${readingId}`);
    assert.equal(afterDelete.status, 404);
  });

  it('paginates readings with validated limits and user scoped totals', async () => {
    const { agent } = await registerAgent('pagination@example.com');
    const { agent: otherAgent } = await registerAgent('pagination-other@example.com');
    const date1 = getPastDateString(1);
    const date2 = getPastDateString(2);

    for (const [date, slot, value] of [
      [date1, 'AFTER_DINNER', 120],
      [date1, 'MORNING', 95],
      [date2, 'AFTER_LUNCH', 150],
    ]) {
      assert.equal((await agent.post('/api/readings').send({ readingDate: date, slot, value })).status, 201);
    }
    assert.equal((await otherAgent.post('/api/readings').send({ readingDate: date1, slot: 'MORNING', value: 99 })).status, 201);

    const defaults = await agent.get('/api/readings');
    assert.equal(defaults.status, 200);
    assert.equal(defaults.body.pagination.currentPage, 1);
    assert.equal(defaults.body.pagination.limit, 20);
    assert.equal(defaults.body.pagination.totalItems, 3);
    assert.equal(defaults.body.pagination.totalPages, 1);
    assert.equal(defaults.body.readings.length, 3);

    const page = await agent.get('/api/readings?page=2&limit=2');
    assert.deepEqual(page.body.data.map((reading) => reading.slot), ['AFTER_LUNCH']);
    assert.equal(page.body.pagination.hasPreviousPage, true);
    assert.equal(page.body.pagination.hasNextPage, false);

    assert.equal((await agent.get('/api/readings?page=0')).status, 400);
    assert.equal((await agent.get('/api/readings?page=1.5')).status, 400);
    assert.equal((await agent.get('/api/readings?limit=101')).status, 400);
    assert.equal((await agent.get('/api/readings?limit=-1')).status, 400);
    assert.equal((await agent.get('/api/readings?limit=100')).body.pagination.limit, 100);
  });

  it('enforces validations on PUT (duplicate slot, future date, and target-date 4-limit)', async () => {
    const { agent } = await registerAgent('putrules@example.com');
    const day1 = getPastDateString(2);
    const day2 = getPastDateString(1);

    // Fill all 4 slots on day1
    for (const slot of ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']) {
      const r = await agent.post('/api/readings').send({
        readingDate: day1,
        slot,
        value: 110,
      });
      assert.equal(r.status, 201);
    }

    // Create 2 readings on day2
    const day2Morning = await agent.post('/api/readings').send({
      readingDate: day2,
      slot: 'MORNING',
      value: 92,
    });
    const day2Lunch = await agent.post('/api/readings').send({
      readingDate: day2,
      slot: 'AFTER_LUNCH',
      value: 132,
    });
    assert.equal(day2Morning.status, 201);
    assert.equal(day2Lunch.status, 201);

    // Try updating day2Lunch to day2 MORNING (duplicate slot on same day)
    const dupOnUpdate = await agent.put(`/api/readings/${day2Lunch.body.reading.id}`).send({
      readingDate: day2,
      slot: 'MORNING',
      value: 130,
    });
    assert.equal(dupOnUpdate.status, 409);
    assert.equal(
      dupOnUpdate.body.error,
      'You already have a Morning reading for this date.'
    );

    // Try moving day2Lunch onto day1 (which already has 4 readings)
    const moveToFullDay = await agent.put(`/api/readings/${day2Lunch.body.reading.id}`).send({
      readingDate: day1,
      slot: 'AFTER_LUNCH',
      value: 130,
    });
    assert.equal(moveToFullDay.status, 400);
    assert.equal(moveToFullDay.body.error, 'You can add only 4 readings per day.');

    // Try updating to future date
    const futureUpdate = await agent.put(`/api/readings/${day2Lunch.body.reading.id}`).send({
      readingDate: getFutureDateString(2),
      slot: 'AFTER_LUNCH',
      value: 130,
    });
    assert.equal(futureUpdate.status, 400);
    assert.equal(futureUpdate.body.error, 'Date cannot be in the future.');
  });

  it('enforces ownership across users for GET, PUT, and DELETE', async () => {
    const { agent: alice } = await registerAgent('alice@example.com', 'Alice');
    const { agent: bob } = await registerAgent('bob@example.com', 'Bob');
    const today = getTodayCalendarDate();

    const aliceReading = await alice.post('/api/readings').send({
      readingDate: today,
      slot: 'MORNING',
      value: 95,
    });
    assert.equal(aliceReading.status, 201);
    const id = aliceReading.body.reading.id;

    // Bob's list does not contain Alice's reading
    const bobList = await bob.get('/api/readings');
    assert.equal(bobList.status, 200);
    assert.equal(bobList.body.readings.length, 0);

    // Bob cannot view, update, or delete Alice's reading
    assert.equal((await bob.get(`/api/readings/${id}`)).status, 404);
    assert.equal(
      (
        await bob.put(`/api/readings/${id}`).send({
          readingDate: today,
          slot: 'MORNING',
          value: 120,
        })
      ).status,
      404
    );
    assert.equal((await bob.delete(`/api/readings/${id}`)).status, 404);

    // Invalid UUID returns 400
    assert.equal((await bob.get('/api/readings/not-a-uuid')).status, 400);
  });

  it('prevents exceeding 4 readings or duplicate slots under concurrent POST requests', async () => {
    const { agent } = await registerAgent('concurrent@example.com');
    const today = getTodayCalendarDate();

    const requests = [
      agent.post('/api/readings').send({ readingDate: today, slot: 'MORNING', value: 90 }),
      agent.post('/api/readings').send({ readingDate: today, slot: 'AFTER_BREAKFAST', value: 120 }),
      agent.post('/api/readings').send({ readingDate: today, slot: 'AFTER_LUNCH', value: 135 }),
      agent.post('/api/readings').send({ readingDate: today, slot: 'AFTER_DINNER', value: 125 }),
      agent.post('/api/readings').send({ readingDate: today, slot: 'MORNING', value: 99 }),
    ];

    const responses = await Promise.all(requests);
    const createdCount = responses.filter((r) => r.status === 201).length;
    const rejectedCount = responses.filter((r) => r.status === 400 || r.status === 409).length;

    assert.equal(createdCount, 4);
    assert.equal(rejectedCount, 1);

    const listRes = await agent.get(`/api/readings?date=${today}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.readings.length, 4);
  });
});
