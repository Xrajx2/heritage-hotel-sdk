/**
 * Example 4: India-locale formatting (INR paise, lakh/crore, GST math, IST dates, i18n).
 *
 * Run standalone (no server required):
 *   npx tsx examples/04-india-formatting.ts
 */
import {
  allocatePaise,
  calculateGST,
  calculateNights,
  formatDateIST,
  formatDateTimeIST,
  formatINR,
  formatINRCompact,
  formatNumberIN,
  formatPercentIN,
  istDateToUTC,
  parseINR,
} from '../src/locale';

const amountPaise = 123_456_750; // ₹12,34,567.50
console.log('Standard INR :', formatINR(amountPaise));
console.log('Compact (en) :', formatINRCompact(123_500_000));
console.log('Compact (hi) :', formatINRCompact(123_500_000, { locale: 'hi' }));
console.log('Compact (gu) :', formatINRCompact(1_200_000_000, { locale: 'gu' }));
console.log('Parsed INR   :', parseINR('₹12,34,567.50'), 'paise');

const gst = calculateGST(12_600_000, 18);
console.log(
  `GST Split    : CGST ${formatINR(gst.cgstPaise)} + SGST ${formatINR(gst.sgstPaise)} = ${formatINR(gst.totalGstPaise)}`,
);
console.log('Split ₹1.00  :', allocatePaise(100, 3), 'paise');

console.log('New Year IST :', formatDateTimeIST('2026-12-31T18:30:00.000Z'));
console.log('IST → UTC    :', istDateToUTC('01/01/2027 00:00'));
console.log('Date-only    :', formatDateIST('2026-12-30'));
console.log('Stay nights  :', calculateNights('30/12/2026', '02/01/2027'));

console.log('Indian count :', formatNumberIN(12_345_678));
console.log('Occupancy %  :', formatPercentIN(86.45));
