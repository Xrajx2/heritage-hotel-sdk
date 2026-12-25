import { AuthError } from '../errors/index';
import {
  formatDateIST,
  formatDateTimeIST,
  formatINR,
  formatINRCompact,
  formatNumberIN,
  formatPercentIN,
  isSupportedLocale,
  t,
  type SupportedLocale,
} from '../locale/index';
import { AvailabilityResource } from '../resources/availability';
import { BookingsResource } from '../resources/bookings';
import { GuestsResource } from '../resources/guests';
import { PaymentsResource } from '../resources/payments';
import { PropertiesResource } from '../resources/properties';
import { RatesResource } from '../resources/rates';
import { RoomsResource } from '../resources/rooms';
import type { HotelClientConfig } from '../types/common';
import { HttpClient } from '../utils/http';

const DEFAULT_BASE_URL = 'https://api.heritagehotels.example/v1';
const DEFAULT_TIMEOUT_MS = 10_000;

function readEnv(key: string): string | undefined {
  if (typeof process === 'undefined' || !process.env) {
    return undefined;
  }
  const value = process.env[key];
  return value && value.trim() ? value.trim() : undefined;
}

/**
 * Convenience formatting helpers bound to the client's configured India locale.
 */
export interface ClientLocaleHelpers {
  readonly locale: SupportedLocale;
  formatINR: (paise: number, options?: Parameters<typeof formatINR>[1]) => string;
  formatINRCompact: (paise: number, options?: Parameters<typeof formatINRCompact>[1]) => string;
  formatDateIST: (input: Date | string) => string;
  formatDateTimeIST: (input: Date | string) => string;
  formatNumberIN: (value: number, options?: Parameters<typeof formatNumberIN>[1]) => string;
  formatPercentIN: (value: number, options?: Parameters<typeof formatPercentIN>[1]) => string;
}

/**
 * Main client for the Heritage Hotel Group India API.
 *
 * Reads fallback configuration from `HOTEL_API_KEY`, `HOTEL_API_BASE_URL`, and `HOTEL_API_LOCALE`
 * when not explicitly supplied in `config`.
 *
 * @example
 * ```ts
 * import { HotelClient } from '@xrajx2/heritage-hotel-sdk';
 *
 * const client = new HotelClient({
 *   apiKey: process.env.HOTEL_API_KEY,
 *   baseUrl: 'http://localhost:4010/v1',
 * });
 *
 * const { data: properties } = await client.properties.list();
 * ```
 */
export class HotelClient {
  /** Heritage hotel property operations. */
  public readonly properties: PropertiesResource;
  /** Room and room-type operations. */
  public readonly rooms: RoomsResource;
  /** Live availability search operations. */
  public readonly availability: AvailabilityResource;
  /** Rate plans and GST-inclusive quoting. */
  public readonly rates: RatesResource;
  /** Reservation lifecycle operations. */
  public readonly bookings: BookingsResource;
  /** Guest directory operations. */
  public readonly guests: GuestsResource;
  /** Payment and GST revenue summaries. */
  public readonly payments: PaymentsResource;
  /** India-locale formatting helpers bound to this client's locale. */
  public readonly locale: ClientLocaleHelpers;

  constructor(config: HotelClientConfig = {}) {
    const envLocale = readEnv('HOTEL_API_LOCALE');
    const resolvedLocale: SupportedLocale =
      config.locale ?? (envLocale && isSupportedLocale(envLocale) ? envLocale : 'en');

    const apiKey = config.apiKey?.trim() || readEnv('HOTEL_API_KEY');
    if (!apiKey) {
      throw new AuthError({
        code: 'MISSING_API_KEY',
        statusCode: 401,
        requestId: 'client_init',
        message: t('error.missingApiKey', undefined, resolvedLocale),
      });
    }

    const baseUrl = config.baseUrl?.trim() || readEnv('HOTEL_API_BASE_URL') || DEFAULT_BASE_URL;
    const fetchImpl = config.fetch ?? globalThis.fetch;
    if (typeof fetchImpl !== 'function') {
      throw new Error('No fetch implementation available. Use Node.js 20+ or supply config.fetch.');
    }

    const http = new HttpClient({
      apiKey,
      baseUrl,
      timeoutMs: config.timeout ?? DEFAULT_TIMEOUT_MS,
      retries: config.retries,
      fetchImpl,
      locale: resolvedLocale,
      hooks: config.hooks,
    });

    this.properties = new PropertiesResource(http);
    this.rooms = new RoomsResource(http);
    this.availability = new AvailabilityResource(http, resolvedLocale);
    this.rates = new RatesResource(http, resolvedLocale);
    this.bookings = new BookingsResource(http, resolvedLocale);
    this.guests = new GuestsResource(http);
    this.payments = new PaymentsResource(http, resolvedLocale);
    this.locale = {
      locale: resolvedLocale,
      formatINR: (paise, options) => formatINR(paise, { locale: resolvedLocale, ...options }),
      formatINRCompact: (paise, options) =>
        formatINRCompact(paise, { locale: resolvedLocale, ...options }),
      formatDateIST: (input) => formatDateIST(input, resolvedLocale),
      formatDateTimeIST: (input) => formatDateTimeIST(input, resolvedLocale),
      formatNumberIN: (value, options) =>
        formatNumberIN(value, { locale: resolvedLocale, ...options }),
      formatPercentIN: (value, options) =>
        formatPercentIN(value, { locale: resolvedLocale, ...options }),
    };
  }
}
