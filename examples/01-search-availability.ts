/**
 * Example 1: Search room availability at Lake Pichola Royal Palace, Udaipur.
 *
 * Run against the local mock server:
 *   Terminal 1: npm run mock
 *   Terminal 2: HOTEL_API_KEY=mock-dev-key-placeholder HOTEL_API_BASE_URL=http://localhost:4010/v1 npx tsx examples/01-search-availability.ts
 */
import { HotelClient, formatDateIST, formatINR, formatINRCompact } from '../src';

async function main() {
  const client = new HotelClient({
    apiKey: process.env.HOTEL_API_KEY ?? 'mock-dev-key-placeholder',
    baseUrl: process.env.HOTEL_API_BASE_URL ?? 'http://localhost:4010/v1',
  });

  const availability = await client.availability.search({
    propertyId: 'prop_udaipur_palace',
    checkIn: '30/12/2026', // Accepts DD/MM/YYYY (IST) or YYYY-MM-DD
    checkOut: '02/01/2027',
    guests: 2,
  });

  console.log(
    `Availability for ${availability.propertyId} (${formatDateIST(availability.checkIn)} → ${formatDateIST(availability.checkOut)}, ${availability.nights} nights):`,
  );

  for (const item of availability.results) {
    console.log(
      `- ${item.roomType.name}: ${item.availableCount} available | Nightly ${formatINR(item.nightlyRatePaise)} | Total incl. GST ${formatINR(item.totalPaise)} (${formatINRCompact(item.totalPaise)})`,
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
