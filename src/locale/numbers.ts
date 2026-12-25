import { t, type SupportedLocale } from './i18n';
import { groupIndianDigits } from './money';

/**
 * Options for Indian digit-grouped number formatting.
 */
export interface FormatNumberINOptions {
  /** Minimum fraction digits. Defaults to `0`. */
  minimumFractionDigits?: number;
  /** Maximum fraction digits. Defaults to `2`. */
  maximumFractionDigits?: number;
  /** Forces the deterministic custom fallback instead of `Intl.NumberFormat('en-IN')`. */
  useFallback?: boolean;
  /** Locale for error messages. */
  locale?: SupportedLocale;
}

/**
 * Formats a number using deterministic Indian 3-2-2 digit grouping without relying on ICU.
 * Exported directly so callers and tests can verify fallback behavior on limited runtimes.
 *
 * @example
 * formatNumberINFallback(1234567.89); // "12,34,567.89"
 */
export function formatNumberINFallback(
  value: number,
  options: Omit<FormatNumberINOptions, 'useFallback'> = {},
): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(t('error.invalidNumber', { value: String(value) }, options.locale));
  }
  const minFrac = Math.max(0, options.minimumFractionDigits ?? 0);
  const maxFrac = Math.max(minFrac, options.maximumFractionDigits ?? 2);
  const isNegative = value < 0;
  const fixed = Math.abs(value).toFixed(maxFrac);
  const [intPart = '0', rawFrac = ''] = fixed.split('.');

  let trimmedFrac = rawFrac;
  while (trimmedFrac.length > minFrac && trimmedFrac.endsWith('0')) {
    trimmedFrac = trimmedFrac.slice(0, -1);
  }

  const groupedInt = groupIndianDigits(intPart);
  const sign = isNegative && (groupedInt !== '0' || Number(trimmedFrac) > 0) ? '-' : '';
  return trimmedFrac.length > 0 ? `${sign}${groupedInt}.${trimmedFrac}` : `${sign}${groupedInt}`;
}

/**
 * Formats a number using Indian digit grouping (`en-IN` via `Intl`, with custom fallback).
 *
 * @example
 * formatNumberIN(1234567); // "12,34,567"
 * formatNumberIN(10000000); // "1,00,00,000"
 */
export function formatNumberIN(value: number, options: FormatNumberINOptions = {}): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError(t('error.invalidNumber', { value: String(value) }, options.locale));
  }
  if (options.useFallback) {
    return formatNumberINFallback(value, options);
  }
  const minFrac = Math.max(0, options.minimumFractionDigits ?? 0);
  const maxFrac = Math.max(minFrac, options.maximumFractionDigits ?? 2);
  try {
    const formatted = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    }).format(Object.is(value, -0) ? 0 : value);

    // Guard against runtimes missing en-IN ICU data (e.g., outputting western 1,234,567)
    if (Math.abs(value) >= 100_000 && /,\d{3},\d{3}/.test(formatted)) {
      return formatNumberINFallback(value, options);
    }
    return formatted;
  } catch {
    return formatNumberINFallback(value, options);
  }
}

/**
 * Formats a percentage value using Indian digit grouping.
 *
 * @param percentValue - Value already expressed as percentage points (e.g. `18` for `18%`, `85.5` for `85.5%`).
 */
export function formatPercentIN(
  percentValue: number,
  options: FormatNumberINOptions = {},
): string {
  return `${formatNumberIN(percentValue, options)}%`;
}

/**
 * Parses an Indian-formatted numeric string (e.g., `"12,34,567.89"` or `"-1,00,000"`) into a number.
 *
 * @throws {SyntaxError} When the string is not a valid number.
 */
export function parseNumberIN(input: string, locale?: SupportedLocale): number {
  if (typeof input !== 'string') {
    throw new SyntaxError(t('error.invalidNumber', { value: String(input) }, locale));
  }
  const cleaned = input.trim().replaceAll(',', '').replace(/%$/, '');
  if (!cleaned || !/^[+-]?\d+(?:\.\d+)?$/.test(cleaned)) {
    throw new SyntaxError(t('error.invalidNumber', { value: input }, locale));
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    throw new SyntaxError(t('error.invalidNumber', { value: input }, locale));
  }
  return num === 0 ? 0 : num;
}
