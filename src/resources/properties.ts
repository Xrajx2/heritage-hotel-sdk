import type { PaginatedResponse, RequestOptions } from '../types/common';
import type { ListPropertiesParams, Property } from '../types/models';
import type { HttpClient } from '../utils/http';
import { paginate } from '../utils/pagination';

/**
 * Operations for browsing heritage hotel properties.
 */
export class PropertiesResource {
  /** @internal */
  constructor(private readonly http: HttpClient) {}

  /**
   * Lists a single page of heritage properties.
   */
  public list(
    params: ListPropertiesParams = {},
    options?: RequestOptions,
  ): Promise<PaginatedResponse<Property>> {
    return this.http.request<PaginatedResponse<Property>>({
      method: 'GET',
      path: '/properties',
      query: {
        page: params.page,
        pageSize: params.pageSize,
        city: params.city,
        state: params.state,
      },
      options,
    });
  }

  /**
   * Auto-paginating async iterator yielding every matching heritage property.
   */
  public listAll(
    params: Omit<ListPropertiesParams, 'page'> = {},
    options?: RequestOptions,
  ): AsyncGenerator<Property, void, undefined> {
    return paginate(
      (pageParams) => this.list({ ...params, ...pageParams }, options),
      params,
      options?.signal,
    );
  }

  /**
   * Fetches a single heritage property by its ID.
   */
  public get(propertyId: string, options?: RequestOptions): Promise<Property> {
    return this.http.request<Property>({
      method: 'GET',
      path: `/properties/${encodeURIComponent(propertyId)}`,
      options,
    });
  }
}
