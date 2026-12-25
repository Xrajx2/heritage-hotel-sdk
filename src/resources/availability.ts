import { normalizeDateOnly } from '../locale/dates';
import type { SupportedLocale } from '../locale/i18n';
import type { RequestOptions } from '../types/common';
import type { AvailabilityResponse, AvailabilitySearchParams } from '../types/models';
import type { HttpClient } from '../utils/http';

/**
 * Operations for searching live room availability across date ranges.
 */
export class AvailabilityResource {
  /** @internal */
  constructor(
    private readonly http: HttpClient,
    private readonly locale: SupportedLocale = 'en',
  ) {}

  /**
   * Searches available room types and total prices (in integer paise) for a stay.
   * Accepts `checkIn` and `checkOut` as either `YYYY-MM-DD` or IST `DD/MM/YYYY`.
   */
  public search(
    params: AvailabilitySearchParams,
    options?: RequestOptions,
  ): Promise<AvailabilityResponse> {
    const checkIn = normalizeDateOnly(params.checkIn, this.locale);
    const checkOut = normalizeDateOnly(params.checkOut, this.locale);

    return this.http.request<AvailabilityResponse>({
      method: 'GET',
      path: '/availability/search',
      query: {
        propertyId: params.propertyId,
        checkIn,
        checkOut,
        guests: params.guests,
      },
      options,
    });
  }
}
