const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { ALL_SLOTS, DEMO_USER, buildSampleReadings } = require('../prisma/seed');

describe('Demo seed data', () => {
  it('creates a dedicated public account and repeatable multi-month readings', () => {
    const readings = buildSampleReadings(new Date(2026, 11, 7));
    const uniqueKeys = new Set(
      readings.map((reading) => `${reading.date.toISOString()}-${reading.slot}`)
    );
    const dates = readings.map((reading) => reading.date.toISOString().slice(0, 10));

    assert.equal(DEMO_USER.name, 'Sweety Demo User');
    assert.equal(DEMO_USER.email, 'demo@sweety.com');
    assert.equal(readings.length, uniqueKeys.size);
    assert.ok(readings.length >= 20);
    assert.ok(dates.some((date) => date.startsWith('2026-11-')));
    assert.ok(dates.some((date) => date.startsWith('2026-12-')));
    assert.ok(readings.every((reading) => reading.value >= 40 && reading.value <= 600));
    assert.deepEqual(
      new Set(readings.map((reading) => reading.slot)),
      new Set(ALL_SLOTS)
    );

    const slotsByDate = new Map();
    for (const reading of readings) {
      const date = reading.date.toISOString().slice(0, 10);
      slotsByDate.set(date, (slotsByDate.get(date) || 0) + 1);
    }
    assert.ok([...slotsByDate.values()].some((count) => count < ALL_SLOTS.length));
    assert.ok([...slotsByDate.values()].every((count) => count <= ALL_SLOTS.length));
  });

  it('handles January by placing previous-month samples in December of the prior year', () => {
    const readings = buildSampleReadings(new Date(2026, 0, 1));
    assert.ok(
      readings.some((reading) => reading.date.toISOString().startsWith('2025-12-'))
    );
    assert.ok(
      readings.some((reading) => reading.date.toISOString().startsWith('2026-01-'))
    );
  });
});
