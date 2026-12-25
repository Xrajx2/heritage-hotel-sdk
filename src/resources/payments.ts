import { normalizeDateOnly } from '../locale/dates';
import type { SupportedLocale } from '../locale/i18n';
import type { RequestOptions } from '../types/common';
import type { PaymentSummary, PaymentSummaryParams } from '../types/models';
import type { HttpClient } from '../utils/http';

/**
 * Operations for retrieving aggregated payment and GST revenue summaries.
 */
export class PaymentsResource {
  /** @internal */
  constructor(
    private readonly http: HttpClient,
    private readonly locale: SupportedLocale = 'en',
  ) {}

  /**
   * Fetches an aggregated payment and GST summary (all monetary values in integer paise).
   */
  public getSummary(
    params: PaymentSummaryParams = {},
    options?: RequestOptions,
  ): Promise<PaymentSummary> {
    return this.http.request<PaymentSummary>({
      method: 'GET',
      path: '/payments/summary',
      query: {
        propertyId: params.propertyId,
        fromDate: params.fromDate ? normalizeDateOnly(params.fromDate, this.locale) : undefined,
        toDate: params.toDate ? normalizeDateOnly(params.toDate, this.locale) : undefined,
      },
      options,
    });
  }
}
