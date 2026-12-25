import { describe, expect, it } from 'vitest';
import {
  calculateNights,
  daysInMonth,
  formatDateIST,
  formatDateOnly,
  formatDateTimeIST,
  isLeapYear,
  istDateToUTC,
  isValidCalendarDate,
  normalizeDateOnly,
  parseDateIST,
  toIST,
  toISTParts,
} from '../../../src/locale/dates';

describe('India date & IST utilities', () => {
  it('validates leap years and calendar dates', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2025)).toBe(false);

    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);

    expect(isValidCalendarDate(2024, 2, 29)).toBe(true);
    expect(isValidCalendarDate(2025, 2, 29)).toBe(false);
    expect(isValidCalendarDate(2026, 13, 1)).toBe(false);
    expect(isValidCalendarDate(2026, 1, 0)).toBe(false);
    expect(isValidCalendarDate(2026.5, 1, 1)).toBe(false);
  });

  it('converts UTC timestamps across IST midnight and year boundaries', () => {
    // 2026-12-31T18:29:00Z = 2026-12-31 23:59 IST
    expect(formatDateTimeIST('2026-12-31T18:29:00.000Z')).toBe('31/12/2026 23:59');
    expect(formatDateIST('2026-12-31T18:29:00.000Z')).toBe('31/12/2026');

    // 2026-12-31T18:30:00Z = 2027-01-01 00:00 IST (exact midnight boundary!)
    expect(formatDateTimeIST('2026-12-31T18:30:00.000Z')).toBe('01/01/2027 00:00');
    expect(formatDateIST('2026-12-31T18:30:00.000Z')).toBe('01/01/2027');
    expect(toIST('2026-12-31T18:30:00.000Z')).toBe('2027-01-01T00:00:00+05:30');

    // Leap day UTC → IST
    const parts = toISTParts(new Date('2024-02-28T20:00:00.000Z'));
    expect(parts).toEqual({
      year: 2024,
      month: 2,
      day: 29,
      hour: 1,
      minute: 30,
      second: 0,
    });
  });

  it('parses DD/MM/YYYY IST input and converts back to UTC ISO', () => {
    expect(istDateToUTC('01/01/2027')).toBe('2026-12-31T18:30:00.000Z');
    expect(istDateToUTC('01/01/2027 00:00')).toBe('2026-12-31T18:30:00.000Z');
    expect(istDateToUTC('29/02/2024 14:30')).toBe('2024-02-29T09:00:00.000Z');

    const roundTrip = parseDateIST('25/12/2026 11:15');
    expect(formatDateTimeIST(roundTrip)).toBe('25/12/2026 11:15');

    expect(() => parseDateIST('29/02/2025')).toThrow(RangeError);
    expect(() => parseDateIST('32/01/2026')).toThrow(RangeError);
    expect(() => parseDateIST('25/12/2026 25:00')).toThrow(RangeError);
    expect(() => parseDateIST('2026-12-25')).toThrow(SyntaxError);
    expect(() => parseDateIST(null as unknown as string)).toThrow(SyntaxError);
  });

  it('handles date-only check-in/check-out strings without timezone shift', () => {
    expect(formatDateOnly('2026-12-30')).toBe('30/12/2026');
    expect(formatDateIST('2026-12-30')).toBe('30/12/2026');
    expect(formatDateOnly('2024-02-29')).toBe('29/02/2024');
    expect(() => formatDateOnly('2025-02-29')).toThrow(RangeError);
    expect(() => formatDateOnly('30/12/2026')).toThrow(SyntaxError);

    expect(normalizeDateOnly('2026-12-30')).toBe('2026-12-30');
    expect(normalizeDateOnly('30/12/2026')).toBe('2026-12-30');
    expect(() => normalizeDateOnly('2025-02-29')).toThrow(RangeError);
    expect(() => normalizeDateOnly('29/02/2025')).toThrow(RangeError);
    expect(() => normalizeDateOnly('not-a-date')).toThrow(SyntaxError);
    expect(() => normalizeDateOnly(42 as unknown as string)).toThrow(SyntaxError);
  });

  it('calculates hotel nights across year and leap-day boundaries', () => {
    expect(calculateNights('2026-12-31', '2027-01-01')).toBe(1);
    expect(calculateNights('30/12/2026', '02/01/2027')).toBe(3);
    expect(calculateNights('28/02/2024', '01/03/2024')).toBe(2); // leap year!
    expect(calculateNights('28/02/2025', '01/03/2025')).toBe(1); // non-leap year!
    expect(() => calculateNights('2026-12-30', '2026-12-30')).toThrow(RangeError);
    expect(() => calculateNights('2027-01-02', '2026-12-30')).toThrow(RangeError);
  });

  it('rejects invalid Date objects and timestamp strings', () => {
    expect(() => toISTParts(new Date('invalid'))).toThrow(RangeError);
    expect(() => toISTParts('')).toThrow(SyntaxError);
    expect(() => toISTParts('not-an-iso-date')).toThrow(SyntaxError);
  });
});
