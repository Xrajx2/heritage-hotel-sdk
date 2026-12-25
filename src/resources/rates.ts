import { normalizeDateOnly } from '../locale/dates';
import type { SupportedLocale } from '../locale/i18n';
import type { RequestOptions } from '../types/common';
import type { RatePlan, RateQuote, RateQuoteRequest } from '../types/models';
import type { HttpClient } from '../utils/http';

/**
 * Operations for querying rate plans and calculating GST-inclusive quotes.
 */
export class RatesResource {
  /** @internal */
  constructor(
    private readonly http: HttpClient,
    private readonly locale: SupportedLocale = 'en',
  ) {}

  /**
   * Lists rate plans configured for a heritage property.
   */
  public async list(
    propertyId: string,
    params: { roomTypeId?: string } = {},
    options?: RequestOptions,
  ): Promise<RatePlan[]> {
    const response = await this.http.request<{ data: RatePlan[] }>({
      method: 'GET',
      path: `/properties/${encodeURIComponent(propertyId)}/rates`,
      query: {
        roomTypeId: params.roomTypeId,
      },
      options,
    });
    return response.data;
  }

  /**
   * Requests a GST-inclusive stay quote with prices returned in integer paise.
   * Accepts `checkIn` and `checkOut` as either `YYYY-MM-DD` or IST `DD/MM/YYYY`.
   */
  public quote(payload: RateQuoteRequest, options?: RequestOptions): Promise<RateQuote> {
    const normalized: RateQuoteRequest = {
      ...payload,
      checkIn: normalizeDateOnly(payload.checkIn, this.locale),
      checkOut: normalizeDateOnly(payload.checkOut, this.locale),
    };
    return this.http.request<RateQuote>({
      method: 'POST',
      path: '/rates/quote',
      body: normalized,
      options,
    });
  }
}
