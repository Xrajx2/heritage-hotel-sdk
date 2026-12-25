import { t, type SupportedLocale } from './i18n';

/**
 * Integer number of Indian paise (1 INR = 100 paise).
 * Always stored as a safe integer to prevent floating-point drift.
 */
export type Paise = number;

const PAISE_PER_RUPEE = 100;
const PAISE_PER_LAKH = 10_000_000; // 1,00,000 INR = 1,00,00,000 paise
const PAISE_PER_CRORE = 1_000_000_000; // 1,00,00,000 INR = 1,00,00,00,000 paise

/**
 * Options for formatting an integer paise value as INR.
 */
export interface FormatINROptions {
  /** Whether to include the `₹` symbol. Defaults to `true`. */
  symbol?: boolean;
  /** Whether to display decimals (`.00`). Defaults to `true`. */
  showPaise?: boolean;
  /** Locale used for error messages. */
  locale?: SupportedLocale;
}

/**
 * Options for compact Indian currency formatting (`₹12.35 lakh`, `₹1.2 crore`).
 */
export interface FormatINRCompactOptions {
  /** Maximum fraction digits displayed. Defaults to `2`. */
  maximumFractionDigits?: number;
  /** Locale controlling unit labels (`lakh`/`लाख`/`લાख`, `crore`/`करोड़`/`કરોડ`). */
  locale?: SupportedLocale;
  /** Whether to include the `₹` symbol. Defaults to `true`. */
  symbol?: boolean;
}

/**
 * Result of calculating GST on an integer paise subtotal.
 */
export interface GstAmountBreakdown {
  gstRatePercent: number;
  cgstPaise: Paise;
  sgstPaise: Paise;
  totalGstPaise: Paise;
  grossTotalPaise: Paise;
}

/**
 * Validates that a value is a safe integer representing paise.
 *
 * @throws {RangeError} When the value is not a safe integer.
 */
export function assertPaise(value: number, locale?: SupportedLocale): Paise {
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isSafeInteger(value)) {
    throw new RangeError(t('error.invalidPaise', undefined, locale));
  }
  return value;
}

function assertSafeResult(value: number, locale?: SupportedLocale): Paise {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(t('error.unsafeInteger', undefined, locale));
  }
  return value;
}

/**
 * Applies Indian digit grouping (`12,34,567`) to an unsigned integer string.
 */
export function groupIndianDigits(unsignedDigits: string): string {
  const digits = unsignedDigits.replace(/^0+(?=\d)/, '');
  if (digits.length <= 3) {
    return digits;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedRest},${lastThree}`;
}

/**
 * Formats an integer paise amount using Indian lakh/crore grouping.
 *
 * @example
 * formatINR(123456750); // "₹12,34,567.50"
 * formatINR(-50000);    // "-₹500.00"
 * formatINR(0);         // "₹0.00"
 */
export function formatINR(paise: Paise, options: FormatINROptions = {}): string {
  assertPaise(paise, options.locale);
  const symbol = (options.symbol ?? true) ? '₹' : '';
  const showPaise = options.showPaise ?? true;
  const isNegative = paise < 0;

  // Use BigInt-free safe string conversion for absolute value even at MAX_SAFE_INTEGER
  const abs = Math.abs(paise);
  let rupees: number;
  let remPaise: number;

  if (showPaise) {
    rupees = Math.floor(abs / PAISE_PER_RUPEE);
    remPaise = abs % PAISE_PER_RUPEE;
  } else {
    // Round half away from zero to nearest rupee using pure integer math
    rupees = Math.floor((abs + 50) / PAISE_PER_RUPEE);
    remPaise = 0;
  }

  const groupedRupees = groupIndianDigits(String(rupees));
  const prefix = isNegative ? `-${symbol}` : symbol;
  if (!showPaise) {
    return `${prefix}${groupedRupees}`;
  }
  return `${prefix}${groupedRupees}.${String(remPaise).padStart(2, '0')}`;
}

function formatScaledUnit(
  absPaise: number,
  unitPaise: number,
  maximumFractionDigits: number,
): string {
  const scaled = absPaise / unitPaise;
  const factor = 10 ** maximumFractionDigits;
  const rounded = Math.round((scaled + Number.EPSILON) * factor) / factor;
  const fixed = rounded.toFixed(maximumFractionDigits);
  return fixed.replace(/\.?0+$/, '');
}

/**
 * Formats an integer paise amount in compact Indian notation (`₹12.35 lakh`, `₹1.2 crore`).
 * Amounts below 1 lakh fall back to standard {@link formatINR}.
 *
 * @example
 * formatINRCompact(123500000);   // "₹12.35 lakh"
 * formatINRCompact(12000000000); // "₹1.2 crore"
 */
export function formatINRCompact(paise: Paise, options: FormatINRCompactOptions = {}): string {
  assertPaise(paise, options.locale);
  const symbol = (options.symbol ?? true) ? '₹' : '';
  const maxDigits = Math.max(0, Math.min(4, options.maximumFractionDigits ?? 2));
  const isNegative = paise < 0;
  const abs = Math.abs(paise);
  const prefix = isNegative ? `-${symbol}` : symbol;

  if (abs >= PAISE_PER_CRORE) {
    const value = formatScaledUnit(abs, PAISE_PER_CRORE, maxDigits);
    return `${prefix}${value} ${t('unit.crore', undefined, options.locale)}`;
  }

  // Handle rounding promotion from 99.999 lakh → 1 crore
  if (abs >= PAISE_PER_LAKH) {
    const scaledLakh = formatScaledUnit(abs, PAISE_PER_LAKH, maxDigits);
    if (Number(scaledLakh) >= 100) {
      const value = formatScaledUnit(abs, PAISE_PER_CRORE, maxDigits);
      return `${prefix}${value} ${t('unit.crore', undefined, options.locale)}`;
    }
    return `${prefix}${scaledLakh} ${t('unit.lakh', undefined, options.locale)}`;
  }

  return formatINR(paise, { symbol: options.symbol, locale: options.locale });
}

/**
 * Converts a rupees number (decimal allowed at boundary) to integer paise using safe rounding.
 * Prefer integer paise everywhere internally.
 */
export function rupeesToPaise(rupees: number, locale?: SupportedLocale): Paise {
  if (typeof rupees !== 'number' || !Number.isFinite(rupees)) {
    throw new RangeError(t('error.invalidPaise', undefined, locale));
  }
  const sign = rupees < 0 ? -1 : 1;
  const result = sign * Math.round((Math.abs(rupees) + Number.EPSILON) * PAISE_PER_RUPEE);
  return assertSafeResult(result === 0 ? 0 : result, locale);
}

/**
 * Converts integer paise to a numeric rupee value (for external display interop only).
 */
export function paiseToRupees(paise: Paise, locale?: SupportedLocale): number {
  assertPaise(paise, locale);
  return paise / PAISE_PER_RUPEE;
}

/**
 * Parses an INR string (standard, Indian-grouped, or compact lakh/crore notation) into integer paise.
 *
 * Supported examples:
 * - `"₹12,34,567.50"` → `123456750`
 * - `"-₹500.25"` → `-50025`
 * - `"12.35 lakh"` / `"12.35 lac"` / `"12.35 L"` → `123500000`
 * - `"1.2 crore"` / `"1.2 cr"` → `1200000000`
 * - `"₹ 42,000"` → `4200000`
 *
 * @throws {SyntaxError} When the string cannot be parsed cleanly.
 */
export function parseINR(input: string, locale?: SupportedLocale): Paise {
  if (typeof input !== 'string') {
    throw new SyntaxError(t('error.invalidInrString', { value: String(input) }, locale));
  }
  const trimmed = input.trim();
  if (!trimmed) {
    throw new SyntaxError(t('error.invalidInrString', { value: input }, locale));
  }

  let working = trimmed;
  let negative = false;
  if (working.startsWith('-')) {
    negative = true;
    working = working.slice(1).trim();
  } else if (working.startsWith('+')) {
    working = working.slice(1).trim();
  }

  // Strip currency symbol / INR prefix
  working = working.replace(/^(?:₹|INR|Rs\.?)\s*/i, '').trim();
  if (working.startsWith('-')) {
    if (negative) {
      throw new SyntaxError(t('error.invalidInrString', { value: input }, locale));
    }
    negative = true;
    working = working.slice(1).trim();
  }

  // Check for lakh / crore / thousand suffix
  const unitMatch = working.match(
    /^([0-9,]+(?:\.[0-9]+)?)\s*(crores?|cr|crore|lakhs?|lacs?|l|लाख|करोड़|લાખ|કરોડ)$/i,
  );
  if (unitMatch) {
    const rawNum = unitMatch[1]!.replaceAll(',', '');
    const unit = unitMatch[2]!.toLowerCase();
    const numeric = Number(rawNum);
    if (!Number.isFinite(numeric)) {
      throw new SyntaxError(t('error.invalidInrString', { value: input }, locale));
    }
    const isCrore =
      unit === 'cr' || unit === 'crore' || unit === 'crores' || unit === 'करोड़' || unit === 'કરોડ';
    const multiplier = isCrore ? PAISE_PER_CRORE : PAISE_PER_LAKH;
    const absPaise = Math.round((numeric + Number.EPSILON) * multiplier);
    const signed = negative ? -absPaise : absPaise;
    return assertSafeResult(signed === 0 ? 0 : signed, locale);
  }

  // Plain rupee amount with optional commas and decimals
  const plainMatch = working.match(/^([0-9][0-9,]*)(?:\.([0-9]+))?$/);
  if (!plainMatch) {
    throw new SyntaxError(t('error.invalidInrString', { value: input }, locale));
  }

  const wholeDigits = plainMatch[1]!.replaceAll(',', '');
  const fracDigits = plainMatch[2] ?? '';
  if (!/^\d+$/.test(wholeDigits)) {
    throw new SyntaxError(t('error.invalidInrString', { value: input }, locale));
  }

  // Exact rounding of fractional digits beyond 2 places using integer math
  const padded = (fracDigits + '000').slice(0, 3);
  const basePaise = Number(padded.slice(0, 2));
  const roundDigit = Number(padded[2]);
  const roundedPaise = basePaise + (roundDigit >= 5 ? 1 : 0);

  const absPaise = Number(wholeDigits) * PAISE_PER_RUPEE + roundedPaise;
  const signed = negative ? -absPaise : absPaise;
  return assertSafeResult(signed === 0 ? 0 : signed, locale);
}

/**
 * Adds two or more integer paise amounts safely with overflow checking.
 */
export function addPaise(...amounts: Paise[]): Paise {
  let total = 0;
  for (const amount of amounts) {
    assertPaise(amount);
    total += amount;
    assertSafeResult(total);
  }
  return total === 0 ? 0 : total;
}

/**
 * Subtracts integer paise `b` from `a` safely with overflow checking.
 */
export function subtractPaise(a: Paise, b: Paise): Paise {
  assertPaise(a);
  assertPaise(b);
  return assertSafeResult(a - b === 0 ? 0 : a - b);
}

/**
 * Multiplies an integer paise amount by a factor and rounds half-away-from-zero to an integer paise.
 */
export function multiplyPaise(amount: Paise, factor: number): Paise {
  assertPaise(amount);
  if (typeof factor !== 'number' || !Number.isFinite(factor)) {
    throw new RangeError(t('error.invalidNumber', { value: String(factor) }));
  }
  const sign = (amount < 0 ? -1 : 1) * (factor < 0 ? -1 : 1);
  const absResult = Math.floor(Math.abs(amount) * Math.abs(factor) + 0.5 + Number.EPSILON);
  const result = sign * absResult;
  return assertSafeResult(result === 0 ? 0 : result);
}

/**
 * Calculates Indian GST (split into equal CGST and SGST halves) in integer paise.
 * Any odd 1 paisa remainder is assigned to SGST so `cgst + sgst === totalGst`.
 */
export function calculateGST(subtotalPaise: Paise, gstRatePercent: number): GstAmountBreakdown {
  assertPaise(subtotalPaise);
  if (
    typeof gstRatePercent !== 'number' ||
    !Number.isFinite(gstRatePercent) ||
    gstRatePercent < 0
  ) {
    throw new RangeError(t('error.invalidNumber', { value: String(gstRatePercent) }));
  }
  const totalGstPaise = multiplyPaise(subtotalPaise, gstRatePercent / 100);
  const cgstPaise = Math.trunc(totalGstPaise / 2);
  const sgstPaise = subtractPaise(totalGstPaise, cgstPaise);
  const grossTotalPaise = addPaise(subtotalPaise, totalGstPaise);
  return {
    gstRatePercent,
    cgstPaise,
    sgstPaise,
    totalGstPaise,
    grossTotalPaise,
  };
}

/**
 * Splits an integer paise amount across `parts` equal buckets without losing remainder paise.
 * Remainder paise are distributed one per bucket starting from index 0.
 *
 * @example
 * allocatePaise(100, 3); // [34, 33, 33]
 */
export function allocatePaise(totalPaise: Paise, parts: number): Paise[] {
  assertPaise(totalPaise);
  if (!Number.isInteger(parts) || parts <= 0) {
    throw new RangeError(t('error.invalidNumber', { value: String(parts) }));
  }
  const sign = totalPaise < 0 ? -1 : 1;
  const absTotal = Math.abs(totalPaise);
  const base = Math.floor(absTotal / parts);
  const remainder = absTotal % parts;
  return Array.from({ length: parts }, (_, idx) => {
    const share = base + (idx < remainder ? 1 : 0);
    return share === 0 ? 0 : sign * share;
  });
}
