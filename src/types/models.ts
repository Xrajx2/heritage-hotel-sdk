import type { Paise } from '../locale/money';
import type { PaginationParams } from './common';

/**
 * A heritage hotel property in the group portfolio.
 */
export interface Property {
  id: string;
  name: string;
  city: string;
  state: string;
  heritageEra: string;
  starRating: number;
  gstin: string;
  checkInTime: string;
  checkOutTime: string;
  amenities?: string[];
  createdAt: string;
}

/**
 * Filter and pagination parameters for listing properties.
 */
export interface ListPropertiesParams extends PaginationParams {
  city?: string;
  state?: string;
}

/**
 * Room category template defining capacity, area, base rate, and GST slab.
 */
export interface RoomType {
  id: string;
  propertyId: string;
  name: string;
  maxOccupancy: number;
  areaSqFt: number;
  baseRatePaise: Paise;
  gstRatePercent: number;
}

/**
 * Physical room instance within a property.
 */
export interface Room {
  id: string;
  propertyId: string;
  roomTypeId: string;
  roomNumber: string;
  floor: number;
  wing?: string;
  status: 'available' | 'occupied' | 'maintenance';
}

/**
 * Filter and pagination parameters for listing rooms.
 */
export interface ListRoomsParams extends PaginationParams {
  roomTypeId?: string;
}

/**
 * Search parameters for room availability.
 * `checkIn` and `checkOut` accept either `YYYY-MM-DD` or `DD/MM/YYYY`.
 */
export interface AvailabilitySearchParams {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

/**
 * Availability entry for one matching room type.
 */
export interface AvailabilityItem {
  roomType: RoomType;
  availableCount: number;
  nightlyRatePaise: Paise;
  nights: number;
  totalBasePaise: Paise;
  gstPaise: Paise;
  totalPaise: Paise;
}

/**
 * Availability search response containing matched room types and pricing in paise.
 */
export interface AvailabilityResponse {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  nights: number;
  results: AvailabilityItem[];
}

/**
 * Rate plan offered for a room type.
 */
export interface RatePlan {
  id: string;
  propertyId: string;
  roomTypeId: string;
  name: string;
  nightlyRatePaise: Paise;
  gstRatePercent: number;
  refundable: boolean;
  includesBreakfast: boolean;
}

/**
 * Input payload for requesting a GST-inclusive stay quote.
 */
export interface RateQuoteRequest {
  propertyId: string;
  roomTypeId: string;
  ratePlanId?: string;
  checkIn: string;
  checkOut: string;
  guests: number;
}

/**
 * GST tax breakdown in integer paise.
 */
export interface GstBreakdown {
  gstRatePercent: number;
  cgstPaise: Paise;
  sgstPaise: Paise;
  totalGstPaise: Paise;
}

/**
 * Calculated rate quote response in integer paise.
 */
export interface RateQuote {
  propertyId: string;
  roomTypeId: string;
  ratePlanId?: string;
  nights: number;
  nightlyRatePaise: Paise;
  subtotalPaise: Paise;
  gst: GstBreakdown;
  totalPaise: Paise;
  quotedAt: string;
}

/**
 * Lifecycle status of a reservation.
 */
export type BookingStatus = 'confirmed' | 'modified' | 'cancelled' | 'checked_in' | 'checked_out';

/**
 * Booking record returned by the API.
 */
export interface Booking {
  id: string;
  propertyId: string;
  roomTypeId: string;
  roomId?: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  status: BookingStatus;
  nights: number;
  subtotalPaise: Paise;
  gst: GstBreakdown;
  totalPaise: Paise;
  currency: 'INR';
  specialRequests?: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Filter and pagination parameters for listing bookings.
 */
export interface ListBookingsParams extends PaginationParams {
  propertyId?: string;
  status?: BookingStatus;
}

/**
 * Payload for creating a booking.
 * `checkIn` and `checkOut` accept either `YYYY-MM-DD` or `DD/MM/YYYY`.
 */
export interface CreateBookingRequest {
  propertyId: string;
  roomTypeId: string;
  guestId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  ratePlanId?: string;
  specialRequests?: string;
}

/**
 * Payload for modifying an existing booking.
 */
export interface ModifyBookingRequest {
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  specialRequests?: string;
}

/**
 * Optional payload when cancelling a booking.
 */
export interface CancelBookingRequest {
  reason?: string;
}

/**
 * Guest profile record.
 */
export interface Guest {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  nationality: string;
  city?: string;
  createdAt: string;
}

/**
 * Filter and pagination parameters for listing guests.
 */
export interface ListGuestsParams extends PaginationParams {
  query?: string;
}

/**
 * Payload for creating a new guest profile.
 */
export interface CreateGuestRequest {
  fullName: string;
  email: string;
  phone: string;
  nationality?: string;
  city?: string;
}

/**
 * Per-property revenue breakdown item inside a {@link PaymentSummary}.
 */
export interface PaymentSummaryPropertyItem {
  propertyId: string;
  propertyName: string;
  bookingCount: number;
  grossRevenuePaise: Paise;
  gstCollectedPaise: Paise;
}

/**
 * Query parameters for fetching payment summaries.
 */
export interface PaymentSummaryParams {
  propertyId?: string;
  fromDate?: string;
  toDate?: string;
}

/**
 * Aggregated payment and GST summary response (all amounts in integer paise).
 */
export interface PaymentSummary {
  currency: 'INR';
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  grossRevenuePaise: Paise;
  gstCollectedPaise: Paise;
  netRevenuePaise: Paise;
  averageBookingValuePaise: Paise;
  byProperty: PaymentSummaryPropertyItem[];
  generatedAt: string;
}
