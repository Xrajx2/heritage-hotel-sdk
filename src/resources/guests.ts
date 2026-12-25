import type { PaginatedResponse, RequestOptions } from '../types/common';
import type { CreateGuestRequest, Guest, ListGuestsParams } from '../types/models';
import type { HttpClient } from '../utils/http';
import { paginate } from '../utils/pagination';

/**
 * Operations for reading and creating guest profiles.
 */
export class GuestsResource {
  /** @internal */
  constructor(private readonly http: HttpClient) {}

  /**
   * Lists a single page of guest profiles.
   */
  public list(
    params: ListGuestsParams = {},
    options?: RequestOptions,
  ): Promise<PaginatedResponse<Guest>> {
    return this.http.request<PaginatedResponse<Guest>>({
      method: 'GET',
      path: '/guests',
      query: {
        page: params.page,
        pageSize: params.pageSize,
        query: params.query,
      },
      options,
    });
  }

  /**
   * Auto-paginating async iterator yielding every matching guest profile.
   */
  public listAll(
    params: Omit<ListGuestsParams, 'page'> = {},
    options?: RequestOptions,
  ): AsyncGenerator<Guest, void, undefined> {
    return paginate(
      (pageParams) => this.list({ ...params, ...pageParams }, options),
      params,
      options?.signal,
    );
  }

  /**
   * Fetches a single guest profile by ID.
   */
  public get(guestId: string, options?: RequestOptions): Promise<Guest> {
    return this.http.request<Guest>({
      method: 'GET',
      path: `/guests/${encodeURIComponent(guestId)}`,
      options,
    });
  }

  /**
   * Creates a new guest profile.
   */
  public create(payload: CreateGuestRequest, options?: RequestOptions): Promise<Guest> {
    return this.http.request<Guest>({
      method: 'POST',
      path: '/guests',
      body: payload,
      options,
    });
  }
}
