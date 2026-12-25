import { t, type SupportedLocale } from './i18n';

/**
 * Fixed UTC offset for Indian Standard Time (Asia/Kolkata): UTC+05:30.
 * India does not observe Daylight Saving Time.
 */
export const IST_OFFSET_MINUTES = 330;
export const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60_000;
export const IST_TIMEZONE = 'Asia/Kolkata';

const MS_PER_DAY = 86_400_000;

/**
 * Calendar date components in IST.
 */
export interface ISTDateParts {
  year: number;
  month: number; // 1–12
  day: number; // 1–31
  hour: number; // 0–23
  minute: number; // 0–59
  second: number; // 0–59
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Returns `true` if `year` is a Gregorian leap year.
 */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns the number of days in the given 1-indexed month of a year.
 */
export function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/**
 * Checks whether `(year, month, day)` forms a valid Gregorian calendar date.
 */
export function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }
  if (year < 1 || year > 9999 || month < 1 || month > 12) {
    return false;
  }
  return day >= 1 && day <= daysInMonth(year, month);
}

function toDate(input: Date | string, locale?: SupportedLocale): Date {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) {
      throw new RangeError(
        t('error.invalidDate', { value: 'Invalid Date', expected: 'ISO 8601 UTC' }, locale),
      );
    }
    return input;
  }
  if (typeof input !== 'string' || !input.trim()) {
    throw new SyntaxError(
      t('error.invalidDate', { value: String(input), expected: 'ISO 8601 UTC' }, locale),
    );
  }
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) {
    throw new SyntaxError(
      t('error.invalidDate', { value: input, expected: 'ISO 8601 UTC' }, locale),
    );
  }
  return parsed;
}

/**
 * Converts a UTC `Date` or ISO 8601 timestamp string into IST (`Asia/Kolkata`) calendar parts.
 */
export function toISTParts(input: Date | string, locale?: SupportedLocale): ISTDateParts {
  const date = toDate(input, locale);
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds(),
  };
}

/**
 * Formats a UTC `Date` or ISO 8601 timestamp into an IST ISO-like string with `+05:30` offset.
 *
 * @example
 * toIST('2026-12-31T20:00:00.000Z'); // "2027-01-01T01:30:00+05:30"
 */
export function toIST(input: Date | string, locale?: SupportedLocale): string {
  const p = toISTParts(input, locale);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}+05:30`;
}

/**
 * Formats a UTC timestamp or date-only `YYYY-MM-DD` string as `DD/MM/YYYY` in IST.
 * Date-only strings (`YYYY-MM-DD`) are preserved without timezone shifting so check-in/check-out
 * dates never drift across midnight.
 *
 * @example
 * formatDateIST('2026-12-31T18:30:00.000Z'); // "01/01/2027"
 * formatDateIST('2026-12-30');               // "30/12/2026"
 */
export function formatDateIST(input: Date | string, locale?: SupportedLocale): string {
  if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())) {
    return formatDateOnly(input.trim(), locale);
  }
  const p = toISTParts(input, locale);
  return `${pad2(p.day)}/${pad2(p.month)}/${p.year}`;
}

/**
 * Formats a UTC timestamp as `DD/MM/YYYY HH:mm` in IST (`Asia/Kolkata`).
 *
 * @example
 * formatDateTimeIST('2026-12-31T18:30:00.000Z'); // "01/01/2027 00:00"
 */
export function formatDateTimeIST(input: Date | string, locale?: SupportedLocale): string {
  const p = toISTParts(input, locale);
  return `${pad2(p.day)}/${pad2(p.month)}/${p.year} ${pad2(p.hour)}:${pad2(p.minute)}`;
}

/**
 * Formats a date-only `YYYY-MM-DD` string as `DD/MM/YYYY` without any timezone shift.
 */
export function formatDateOnly(dateOnly: string, locale?: SupportedLocale): string {
  const match = dateOnly.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    throw new SyntaxError(
      t('error.invalidDate', { value: dateOnly, expected: 'YYYY-MM-DD' }, locale),
    );
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isValidCalendarDate(year, month, day)) {
    throw new RangeError(
      t('error.invalidDate', { value: dateOnly, expected: 'YYYY-MM-DD' }, locale),
    );
  }
  return `${pad2(day)}/${pad2(month)}/${year}`;
}

/**
 * Parses a `DD/MM/YYYY` (or `DD/MM/YYYY HH:mm`) IST string into a UTC `Date`.
 * For date-only input, midnight `00:00` IST is used (i.e., `18:30` UTC on the previous day).
 */
export function parseDateIST(input: string, locale?: SupportedLocale): Date {
  if (typeof input !== 'string') {
    throw new SyntaxError(
      t('error.invalidDate', { value: String(input), expected: 'DD/MM/YYYY' }, locale),
    );
  }
  const trimmed = input.trim();
  const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?$/);
  if (!match) {
    throw new SyntaxError(
      t('error.invalidDate', { value: input, expected: 'DD/MM/YYYY or DD/MM/YYYY HH:mm' }, locale),
    );
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;

  if (
    !isValidCalendarDate(year, month, day) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    throw new RangeError(
      t('error.invalidDate', { value: input, expected: 'valid DD/MM/YYYY [HH:mm]' }, locale),
    );
  }

  const utcMs = Date.UTC(year, month - 1, day, hour, minute, 0, 0) - IST_OFFSET_MS;
  return new Date(utcMs);
}

/**
 * Converts an IST date string (`DD/MM/YYYY` or `DD/MM/YYYY HH:mm`) to an ISO 8601 UTC wire string.
 *
 * @example
 * istDateToUTC('01/01/2027 00:00'); // "2026-12-31T18:30:00.000Z"
 */
export function istDateToUTC(input: string, locale?: SupportedLocale): string {
  return parseDateIST(input, locale).toISOString();
}

/**
 * Normalizes a hotel stay date input (`YYYY-MM-DD` or `DD/MM/YYYY`) into canonical wire format `YYYY-MM-DD`.
 * Never introduces timezone offsets so check-in/check-out stay dates remain exact.
 */
export function normalizeDateOnly(input: string, locale?: SupportedLocale): string {
  if (typeof input !== 'string') {
    throw new SyntaxError(
      t(
        'error.invalidDate',
        { value: String(input), expected: 'YYYY-MM-DD or DD/MM/YYYY' },
        locale,
      ),
    );
  }
  const trimmed = input.trim();

  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      throw new RangeError(
        t('error.invalidDate', { value: input, expected: 'YYYY-MM-DD' }, locale),
      );
    }
    return trimmed;
  }

  const istMatch = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (istMatch) {
    const day = Number(istMatch[1]);
    const month = Number(istMatch[2]);
    const year = Number(istMatch[3]);
    if (!isValidCalendarDate(year, month, day)) {
      throw new RangeError(
        t('error.invalidDate', { value: input, expected: 'DD/MM/YYYY' }, locale),
      );
    }
    return `${year}-${pad2(month)}-${pad2(day)}`;
  }

  throw new SyntaxError(
    t('error.invalidDate', { value: input, expected: 'YYYY-MM-DD or DD/MM/YYYY' }, locale),
  );
}

/**
 * Computes the number of hotel nights between date-only `checkIn` and `checkOut` strings.
 * Accepts `YYYY-MM-DD` or `DD/MM/YYYY`.
 *
 * @throws {RangeError} When `checkOut` is not strictly after `checkIn`.
 */
export function calculateNights(
  checkIn: string,
  checkOut: string,
  locale?: SupportedLocale,
): number {
  const startIso = normalizeDateOnly(checkIn, locale);
  const endIso = normalizeDateOnly(checkOut, locale);
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  const startMs = Date.UTC(sy!, sm! - 1, sd!);
  const endMs = Date.UTC(ey!, em! - 1, ed!);
  const nights = Math.round((endMs - startMs) / MS_PER_DAY);
  if (nights <= 0) {
    throw new RangeError(
      t('error.invalidDateRange', { checkIn: startIso, checkOut: endIso }, locale),
    );
  }
  return nights;
}
