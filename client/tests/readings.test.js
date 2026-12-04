import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  READING_SLOTS,
  formatDisplayDate,
  getGlucoseStatus,
  getSlotLabel,
  getTodayDateString,
} from '../src/utils/readings.js';

describe('Client Reading Utilities', () => {
  it('exposes the four allowed glucose reading slots with readable labels', () => {
    assert.equal(READING_SLOTS.length, 4);
    assert.equal(getSlotLabel('MORNING'), 'Morning');
    assert.equal(getSlotLabel('AFTER_BREAKFAST'), 'After Breakfast');
    assert.equal(getSlotLabel('AFTER_LUNCH'), 'After Lunch');
    assert.equal(getSlotLabel('AFTER_DINNER'), 'After Dinner');
  });

  it('formats YYYY-MM-DD calendar strings safely without timezone drift', () => {
    assert.equal(formatDisplayDate('2026-12-01'), 'Dec 01, 2026');
    assert.equal(formatDisplayDate('2026-01-15'), 'Jan 15, 2026');
    assert.equal(formatDisplayDate(''), '');
  });

  it('returns today in YYYY-MM-DD format', () => {
    assert.match(getTodayDateString(), /^\d{4}-\d{2}-\d{2}$/);
  });

  it('classifies glucose readings into Low, In Range, and Elevated', () => {
    assert.equal(getGlucoseStatus(65).label, 'Low');
    assert.equal(getGlucoseStatus(110).label, 'In Range');
    assert.equal(getGlucoseStatus(140).label, 'In Range');
    assert.equal(getGlucoseStatus(175).label, 'Elevated');
  });
});
