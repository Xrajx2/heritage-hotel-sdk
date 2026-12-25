import { normalizeDateOnly } from '../locale/dates';
import type { SupportedLocale } from '../locale/i18n';
import type { PaginatedResponse, RequestOptions } from '../types/common';
import type {
  Booking,
  CancelBookingRequest,
  CreateBookingRequest,
  ListBookingsParams,
  ModifyBookingRequest,
} from '../types/models';
import type { HttpClient } from '../utils/http';
import { paginate } from '../utils/pagination';

/**
 * Operations for creating, retrieving, modifying, and cancelling reservations.
 */
export class BookingsResource {
  /** @internal */
  constructor(
    private readonly http: HttpClient,
    private readonly locale: SupportedLocale = 'en',
  ) {}

  /**
   * Lists a single page of bookings.
   */
  public list(
    params: ListBookingsParams = {},
    options?: RequestOptions,
  ): Promise<PaginatedResponse<Booking>> {
    return this.http.request<PaginatedResponse<Booking>>({
      method: 'GET',
      path: '/bookings',
      query: {
        page: params.page,
        pageSize: params.pageSize,
        propertyId: params.propertyId,
        status: params.status,
      },
      options,
    });
  }

  /**
   * Auto-paginating async iterator yielding every matching booking.
   */
  public listAll(
    params: Omit<ListBookingsParams, 'page'> = {},
    options?: RequestOptions,
  ): AsyncGenerator<Booking, void, undefined> {
    return paginate(
      (pageParams) => this.list({ ...params, ...pageParams }, options),
      params,
      options?.signal,
    );
  }

  /**
   * Fetches a single booking by ID.
   */
  public get(bookingId: string, options?: RequestOptions): Promise<Booking> {
    return this.http.request<Booking>({
      method: 'GET',
      path: `/bookings/${encodeURIComponent(bookingId)}`,
      options,
    });
  }

  /**
   * Creates a new booking.
   * Pass `options.idempotencyKey` to enable safe retries without creating duplicate bookings.
   * Accepts `checkIn` and `checkOut` as either `YYYY-MM-DD` or IST `DD/MM/YYYY`.
   */
  public create(payload: CreateBookingRequest, options?: RequestOptions): Promise<Booking> {
    const normalized: CreateBookingRequest = {
      ...payload,
      checkIn: normalizeDateOnly(payload.checkIn, this.locale),
      checkOut: normalizeDateOnly(payload.checkOut, this.locale),
    };
    return this.http.request<Booking>({
      method: 'POST',
      path: '/bookings',
      body: normalized,
      options,
    });
  }

  /**
   * Modifies an existing booking's dates, guest count, or special requests.
   * Pass `options.idempotencyKey` to allow safe automatic retries.
   */
  public modify(
    bookingId: string,
    payload: ModifyBookingRequest,
    options?: RequestOptions,
  ): Promise<Booking> {
    const normalized: ModifyBookingRequest = {
      ...payload,
      ...(payload.checkIn ? { checkIn: normalizeDateOnly(payload.checkIn, this.locale) } : {}),
      ...(payload.checkOut ? { checkOut: normalizeDateOnly(payload.checkOut, this.locale) } : {}),
    };
    return this.http.request<Booking>({
      method: 'PATCH',
      path: `/bookings/${encodeURIComponent(bookingId)}`,
      body: normalized,
      options,
    });
  }

  /**
   * Cancels an existing booking with an optional cancellation reason.
   */
  public cancel(
    bookingId: string,
    payload: CancelBookingRequest = {},
    options?: RequestOptions,
  ): Promise<Booking> {
    return this.http.request<Booking>({
      method: 'POST',
      path: `/bookings/${encodeURIComponent(bookingId)}/cancel`,
      body: payload,
      options,
    });
  }
}
