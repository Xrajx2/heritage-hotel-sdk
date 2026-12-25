import { describe, expect, it } from 'vitest';
import {
  addPaise,
  allocatePaise,
  assertPaise,
  calculateGST,
  formatINR,
  formatINRCompact,
  groupIndianDigits,
  multiplyPaise,
  paiseToRupees,
  parseINR,
  rupeesToPaise,
  subtractPaise,
} from '../../../src/locale/money';

describe('India money utilities (paise)', () => {
  it('groups Indian digits accurately', () => {
    expect(groupIndianDigits('0')).toBe('0');
    expect(groupIndianDigits('999')).toBe('999');
    expect(groupIndianDigits('1000')).toBe('1,000');
    expect(groupIndianDigits('99999')).toBe('99,999');
    expect(groupIndianDigits('100000')).toBe('1,00,000');
    expect(groupIndianDigits('1234567')).toBe('12,34,567');
    expect(groupIndianDigits('10000000')).toBe('1,00,00,000');
    expect(groupIndianDigits('123456789012')).toBe('1,23,45,67,89,012');
  });

  it('formats INR with lakh/crore grouping and edge cases', () => {
    expect(formatINR(0)).toBe('₹0.00');
    expect(formatINR(1)).toBe('₹0.01');
    expect(formatINR(50)).toBe('₹0.50');
    expect(formatINR(100)).toBe('₹1.00');
    expect(formatINR(123456750)).toBe('₹12,34,567.50');
    expect(formatINR(10000000)).toBe('₹1,00,000.00');
    expect(formatINR(1000000000)).toBe('₹1,00,00,000.00');
    expect(formatINR(-50025)).toBe('-₹500.25');
    expect(formatINR(-123456750)).toBe('-₹12,34,567.50');
    expect(formatINR(123456750, { symbol: false })).toBe('12,34,567.50');
    expect(formatINR(1234550, { showPaise: false })).toBe('₹12,346');
    expect(formatINR(-1234550, { showPaise: false })).toBe('-₹12,346');
    expect(formatINR(1234549, { showPaise: false })).toBe('₹12,345');
    expect(formatINR(Number.MAX_SAFE_INTEGER)).toContain('₹');
  });

  it('formats compact INR across lakh/crore boundaries and locales', () => {
    expect(formatINRCompact(0)).toBe('₹0.00');
    expect(formatINRCompact(9999999)).toBe('₹99,999.99'); // just below 1 lakh
    expect(formatINRCompact(10000000)).toBe('₹1 lakh'); // exact 1 lakh
    expect(formatINRCompact(123500000)).toBe('₹12.35 lakh');
    expect(formatINRCompact(999999000)).toBe('₹1 crore'); // rounds up across boundary
    expect(formatINRCompact(1000000000)).toBe('₹1 crore');
    expect(formatINRCompact(1200000000)).toBe('₹1.2 crore');
    expect(formatINRCompact(12345678900)).toBe('₹12.35 crore');
    expect(formatINRCompact(-123500000)).toBe('-₹12.35 lakh');
    expect(formatINRCompact(123500000, { symbol: false })).toBe('12.35 lakh');
    expect(formatINRCompact(123500000, { locale: 'hi' })).toBe('₹12.35 लाख');
    expect(formatINRCompact(1200000000, { locale: 'hi' })).toBe('₹1.2 करोड़');
    expect(formatINRCompact(123500000, { locale: 'gu' })).toBe('₹12.35 લાખ');
    expect(formatINRCompact(1200000000, { locale: 'gu' })).toBe('₹1.2 કરોડ');
  });

  it('parses INR strings in standard and compact forms', () => {
    expect(parseINR('₹12,34,567.50')).toBe(123456750);
    expect(parseINR('INR 42,000')).toBe(4200000);
    expect(parseINR('Rs. 1,500.25')).toBe(150025);
    expect(parseINR('-₹500.25')).toBe(-50025);
    expect(parseINR('₹-500.25')).toBe(-50025);
    expect(parseINR('+₹100.00')).toBe(10000);
    expect(parseINR('12.35 lakh')).toBe(123500000);
    expect(parseINR('₹1.2 crore')).toBe(1200000000);
    expect(parseINR('2.5 cr')).toBe(2500000000);
    expect(parseINR('5.5 lac')).toBe(55000000);
    expect(parseINR('100.555')).toBe(10056); // rounds half up
    expect(parseINR('100.554')).toBe(10055);
    expect(parseINR('0')).toBe(0);
    expect(parseINR('-0')).toBe(0);
    expect(parseINR('12.35 लाख')).toBe(123500000);
    expect(parseINR('1.2 કરોડ')).toBe(1200000000);

    expect(() => parseINR('')).toThrow(SyntaxError);
    expect(() => parseINR('abc')).toThrow(SyntaxError);
    expect(() => parseINR('--100')).toThrow(SyntaxError);
    expect(() => parseINR(123 as unknown as string)).toThrow(SyntaxError);
    expect(() => parseINR('₹12.34.56')).toThrow(SyntaxError);
  });

  it('rejects non-integer / unsafe paise inputs', () => {
    expect(() => assertPaise(10.5)).toThrow(RangeError);
    expect(() => assertPaise(Number.NaN)).toThrow(RangeError);
    expect(() => assertPaise(Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => assertPaise(Number.MAX_SAFE_INTEGER + 1)).toThrow(RangeError);
  });

  it('performs safe integer arithmetic without floating-point drift', () => {
    // Classic 0.1 + 0.2 float bug solved in paise
    expect(addPaise(10, 20)).toBe(30);
    expect(addPaise(1000000, -1000000)).toBe(0);
    expect(subtractPaise(100, 100)).toBe(0);
    expect(subtractPaise(500, 125)).toBe(375);
    expect(multiplyPaise(1005, 0.18)).toBe(181);
    expect(multiplyPaise(1000, 0)).toBe(0);
    expect(multiplyPaise(-1000, 1.5)).toBe(-1500);
    expect(() => multiplyPaise(100, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => addPaise(Number.MAX_SAFE_INTEGER, 1)).toThrow(RangeError);
    expect(() => subtractPaise(Number.MIN_SAFE_INTEGER, 1)).toThrow(RangeError);

    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(-0)).toBe(0);
    expect(rupeesToPaise(-19.99)).toBe(-1999);
    expect(paiseToRupees(1999)).toBe(19.99);
    expect(() => rupeesToPaise(Number.NaN)).toThrow(RangeError);
  });

  it('calculates GST split and allocates remainders accurately', () => {
    const gst = calculateGST(12600000, 18);
    expect(gst).toEqual({
      gstRatePercent: 18,
      cgstPaise: 1134000,
      sgstPaise: 1134000,
      totalGstPaise: 2268000,
      grossTotalPaise: 14868000,
    });

    // Odd 1 paisa goes to SGST so cgst + sgst === totalGst
    const oddGst = calculateGST(1005, 18);
    expect(oddGst.cgstPaise + oddGst.sgstPaise).toBe(oddGst.totalGstPaise);
    expect(() => calculateGST(1000, -5)).toThrow(RangeError);

    expect(allocatePaise(100, 3)).toEqual([34, 33, 33]);
    expect(allocatePaise(-100, 3)).toEqual([-34, -33, -33]);
    expect(allocatePaise(0, 3)).toEqual([0, 0, 0]);
    expect(() => allocatePaise(100, 0)).toThrow(RangeError);
  });
});
