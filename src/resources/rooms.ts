import type { PaginatedResponse, RequestOptions } from '../types/common';
import type { ListRoomsParams, Room, RoomType } from '../types/models';
import type { HttpClient } from '../utils/http';
import { paginate } from '../utils/pagination';

/**
 * Operations for inspecting rooms and room types belonging to a heritage property.
 */
export class RoomsResource {
  /** @internal */
  constructor(private readonly http: HttpClient) {}

  /**
   * Lists a single page of rooms for a property.
   */
  public list(
    propertyId: string,
    params: ListRoomsParams = {},
    options?: RequestOptions,
  ): Promise<PaginatedResponse<Room>> {
    return this.http.request<PaginatedResponse<Room>>({
      method: 'GET',
      path: `/properties/${encodeURIComponent(propertyId)}/rooms`,
      query: {
        page: params.page,
        pageSize: params.pageSize,
        roomTypeId: params.roomTypeId,
      },
      options,
    });
  }

  /**
   * Auto-paginating async iterator yielding every matching room in a property.
   */
  public listAll(
    propertyId: string,
    params: Omit<ListRoomsParams, 'page'> = {},
    options?: RequestOptions,
  ): AsyncGenerator<Room, void, undefined> {
    return paginate(
      (pageParams) => this.list(propertyId, { ...params, ...pageParams }, options),
      params,
      options?.signal,
    );
  }

  /**
   * Fetches a single room by property ID and room ID.
   */
  public get(propertyId: string, roomId: string, options?: RequestOptions): Promise<Room> {
    return this.http.request<Room>({
      method: 'GET',
      path: `/properties/${encodeURIComponent(propertyId)}/rooms/${encodeURIComponent(roomId)}`,
      options,
    });
  }

  /**
   * Lists all room categories for a heritage property.
   */
  public async listTypes(propertyId: string, options?: RequestOptions): Promise<RoomType[]> {
    const response = await this.http.request<{ data: RoomType[] }>({
      method: 'GET',
      path: `/properties/${encodeURIComponent(propertyId)}/room-types`,
      options,
    });
    return response.data;
  }
}
