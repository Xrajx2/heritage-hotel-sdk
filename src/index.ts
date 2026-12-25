export { HotelClient, type ClientLocaleHelpers } from './client/hotel-client';

export { PropertiesResource } from './resources/properties';
export { RoomsResource } from './resources/rooms';
export { AvailabilityResource } from './resources/availability';
export { RatesResource } from './resources/rates';
export { BookingsResource } from './resources/bookings';
export { GuestsResource } from './resources/guests';
export { PaymentsResource } from './resources/payments';

export {
  HotelSdkError,
  AuthError,
  ValidationError,
  NotFoundError,
  RateLimitError,
  ServerError,
  NetworkError,
  TimeoutError,
  type HotelSdkErrorOptions,
} from './errors/index';

export { paginate } from './utils/pagination';
export { redactApiKey, redactHeaders, redactObject, redactString } from './utils/redact';

export * from './types/index';
export * from './locale/index';
