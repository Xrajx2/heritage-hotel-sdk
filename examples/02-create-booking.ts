/**
 * Example 2: Create a booking safely using an Idempotency-Key and format timestamps in IST.
 *
 * Run against the local mock server:
 *   Terminal 1: npm run mock
 *   Terminal 2: npx tsx examples/02-create-booking.ts
 */
import { HotelClient, formatDateIST, formatDateTimeIST, formatINR } from '../src';

async function main() {
  const client = new HotelClient({
    apiKey: process.env.HOTEL_API_KEY ?? 'mock-dev-key-placeholder',
    baseUrl: process.env.HOTEL_API_BASE_URL ?? 'http://localhost:4010/v1',
  });

  const guest = await client.guests.create({
    fullName: 'Ananya Joshi',
    email: 'ananya.joshi@example.in',
    phone: '+91-9876543210',
    city: 'Ahmedabad',
  });

  const idempotencyKey = `demo-booking-${Date.now()}`;
  const booking = await client.bookings.create(
    {
      propertyId: 'prop_udaipur_palace',
      roomTypeId: 'rt_maharaja_suite',
      guestId: guest.id,
      checkIn: '30/12/2026',
      checkOut: '02/01/2027',
      guests: 2,
      ratePlanId: 'rp_royal_bb',
      specialRequests: 'Lakeview floor and vegetarian Rajasthani thali',
    },
    { idempotencyKey },
  );

  // Replaying with the same idempotencyKey returns the exact same booking
  const replay = await client.bookings.create(
    {
      propertyId: 'prop_udaipur_palace',
      roomTypeId: 'rt_maharaja_suite',
      guestId: guest.id,
      checkIn: '30/12/2026',
      checkOut: '02/01/2027',
      guests: 2,
      ratePlanId: 'rp_royal_bb',
    },
    { idempotencyKey },
  );

  console.log(`Booking ID: ${booking.id} (replay returned same ID: ${replay.id === booking.id})`);
  console.log(`Stay: ${formatDateIST(booking.checkIn)} → ${formatDateIST(booking.checkOut)}`);
  console.log(`Created at (IST): ${formatDateTimeIST(booking.createdAt)}`);
  console.log(`Subtotal: ${formatINR(booking.subtotalPaise)}`);
  console.log(`GST (${booking.gst.gstRatePercent}%): ${formatINR(booking.gst.totalGstPaise)}`);
  console.log(`Grand Total: ${formatINR(booking.totalPaise)}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
