import { describe, expect, it } from 'vitest';
import {
  formatNumberIN,
  formatNumberINFallback,
  formatPercentIN,
  parseNumberIN,
} from '../../../src/locale/numbers';

describe('India number utilities', () => {
  it('formats numbers using en-IN grouping', () => {
    expect(formatNumberIN(0)).toBe('0');
    expect(formatNumberIN(-0)).toBe('0');
    expect(formatNumberIN(1234)).toBe('1,234');
    expect(formatNumberIN(1234567)).toBe('12,34,567');
    expect(formatNumberIN(1234567.89)).toBe('12,34,567.89');
    expect(formatNumberIN(10000000)).toBe('1,00,00,000');
    expect(formatNumberIN(-1234567.5, { minimumFractionDigits: 2 })).toBe('-12,34,567.50');
    expect(() => formatNumberIN(Number.NaN)).toThrow(RangeError);
  });

  it('matches deterministic custom fallback', () => {
    expect(formatNumberINFallback(0)).toBe('0');
    expect(formatNumberINFallback(-0)).toBe('0');
    expect(formatNumberINFallback(1234567.89)).toBe('12,34,567.89');
    expect(formatNumberINFallback(1234567.5, { minimumFractionDigits: 2 })).toBe('12,34,567.50');
    expect(formatNumberINFallback(-10000000)).toBe('-1,00,00,000');
    expect(formatNumberIN(12345678, { useFallback: true })).toBe('1,23,45,678');
    expect(() => formatNumberINFallback(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('formats percentages and parses Indian-formatted numbers', () => {
    expect(formatPercentIN(18)).toBe('18%');
    expect(formatPercentIN(85.5, { minimumFractionDigits: 1 })).toBe('85.5%');
    expect(formatPercentIN(1234.56)).toBe('1,234.56%');

    expect(parseNumberIN('12,34,567.89')).toBe(1234567.89);
    expect(parseNumberIN('-1,00,000')).toBe(-100000);
    expect(parseNumberIN('85.5%')).toBe(85.5);
    expect(parseNumberIN('-0')).toBe(0);
    expect(() => parseNumberIN('')).toThrow(SyntaxError);
    expect(() => parseNumberIN('12abc')).toThrow(SyntaxError);
    expect(() => parseNumberIN(123 as unknown as string)).toThrow(SyntaxError);
  });
});
