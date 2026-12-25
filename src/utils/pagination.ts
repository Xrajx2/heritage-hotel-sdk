import type { PaginatedResponse, PaginationParams } from '../types/common';

/**
 * Creates an `AsyncGenerator` that transparently iterates through all items of a paginated endpoint.
 *
 * @example
 * for await (const property of client.properties.listAll({ pageSize: 2 })) {
 *   console.log(property.name);
 * }
 */
export async function* paginate<T>(
  fetchPage: (params: PaginationParams) => Promise<PaginatedResponse<T>>,
  initialParams: PaginationParams = {},
  signal?: AbortSignal,
): AsyncGenerator<T, void, undefined> {
  let page = initialParams.page ?? 1;
  const pageSize = initialParams.pageSize ?? 10;

  while (true) {
    if (signal?.aborted) {
      return;
    }
    const response = await fetchPage({ page, pageSize });
    for (const item of response.data) {
      yield item;
    }
    if (!response.pagination.hasNextPage || response.data.length === 0) {
      return;
    }
    page += 1;
  }
}
