import { describe, expect, it } from 'vitest';
import {
  AuthError,
  HotelClient,
  NotFoundError,
  ServerError,
  TimeoutError,
  ValidationError,
  calculateGST,
  formatDateIST,
  formatDateTimeIST,
  formatINR,
  formatINRCompact,
  formatNumberIN,
} from '../../src';

function createClient(overrides: Partial<ConstructorParameters<typeof HotelClient>[0]> = {}) {
  return new HotelClient({
    apiKey: process.env.TEST_MOCK_API_KEY ?? 'integration-mock-key-01',
    baseUrl: process.env.TEST_MOCK_BASE_URL ?? 'http://127.0.0.1:4010/v1',
    retries: { maxRetries: 2, baseDelayMs: 10, maxDelayMs: 50, jitterFactor: 0 },
    timeout: 5000,
    ...overrides,
  });
}

describe('SDK integration tests against mock server', () => {
  it('covers happy paths for properties, rooms, room types, availability, and rates', async () => {
    const client = createClient();

    const page1 = await client.properties.list({ page: 1, pageSize: 2 });
    expect(page1.data).toHaveLength(2);
    expect(page1.pagination.hasNextPage).toBe(true);

    const udaipur = await client.properties.get('prop_udaipur_palace');
    expect(udaipur.city).toBe('Udaipur');
    expect(udaipur.gstin).toBe('08AAACH1234F1Z5');

    const roomTypes = await client.rooms.listTypes('prop_udaipur_palace');
    expect(roomTypes.length).toBeGreaterThanOrEqual(2);

    const roomsPage = await client.rooms.list('prop_udaipur_palace', { page: 1, pageSize: 2 });
    expect(roomsPage.data).toHaveLength(2);

    const singleRoom = await client.rooms.get('prop_udaipur_palace', roomsPage.data[0]!.id);
    expect(singleRoom.propertyId).toBe('prop_udaipur_palace');

    // Accepts DD/MM/YYYY IST stay dates cleanly
    const availability = await client.availability.search({
      propertyId: 'prop_udaipur_palace',
      checkIn: '30/12/2026',
      checkOut: '02/01/2027',
      guests: 2,
    });
    expect(availability.nights).toBe(3);
    expect(availability.checkIn).toBe('2026-12-30');
    expect(availability.checkOut).toBe('2027-01-02');
    expect(availability.results.length).toBeGreaterThan(0);

    const ratePlans = await client.rates.list('prop_udaipur_palace');
    expect(ratePlans.length).toBeGreaterThan(0);

    const quote = await client.rates.quote({
      propertyId: 'prop_udaipur_palace',
      roomTypeId: 'rt_maharaja_suite',
      ratePlanId: 'rp_royal_bb',
      checkIn: '30/12/2026',
      checkOut: '02/01/2027',
      guests: 2,
    });
    expect(quote.nights).toBe(3);
    expect(quote.totalPaise).toBe(quote.subtotalPaise + quote.gst.totalGstPaise);
    const localGst = calculateGST(quote.subtotalPaise, quote.gst.gstRatePercent);
    expect(quote.gst.totalGstPaise).toBe(localGst.totalGstPaise);
  });

  it('auto-paginates across all pages for properties and rooms', async () => {
    const client = createClient();
    const allProps = [];
    for await (const prop of client.properties.listAll({ pageSize: 2 })) {
      allProps.push(prop);
    }
    expect(allProps).toHaveLength(5);

    const allRooms = [];
    for await (const room of client.rooms.listAll('prop_udaipur_palace', { pageSize: 2 })) {
      allRooms.push(room);
    }
    expect(allRooms).toHaveLength(3);
  });

  it('covers guest creation, booking create/get/modify/cancel, and payment summary', async () => {
    const client = createClient();

    const guest = await client.guests.create({
      fullName: 'Rohan Kulkarni',
      email: 'rohan.kulkarni@example.in',
      phone: '+91-9822012345',
      city: 'Pune',
    });
    expect(guest.id).toMatch(/^gst_/);

    const fetchedGuest = await client.guests.get(guest.id);
    expect(fetchedGuest.email).toBe('rohan.kulkarni@example.in');

    const guests = [];
    for await (const g of client.guests.listAll({ pageSize: 2 })) {
      guests.push(g);
    }
    expect(guests.some((g) => g.id === guest.id)).toBe(true);

    const created = await client.bookings.create(
      {
        propertyId: 'prop_jaipur_haveli',
        roomTypeId: 'rt_jharokha_suite',
        guestId: guest.id,
        checkIn: '15/01/2027',
        checkOut: '18/01/2027',
        guests: 2,
        specialRequests: 'Late evening check-in',
      },
      { idempotencyKey: 'idem-lifecycle-001' },
    );
    expect(created.status).toBe('confirmed');
    expect(created.nights).toBe(3);

    const fetched = await client.bookings.get(created.id);
    expect(fetched.id).toBe(created.id);

    const modified = await client.bookings.modify(
      created.id,
      { checkOut: '19/01/2027', guests: 3 },
      { idempotencyKey: 'idem-modify-001' },
    );
    expect(modified.status).toBe('modified');
    expect(modified.nights).toBe(4);
    expect(modified.guests).toBe(3);

    const cancelled = await client.bookings.cancel(created.id, { reason: 'Weather delay' });
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.cancellationReason).toBe('Weather delay');

    const allBookings = [];
    for await (const b of client.bookings.listAll({ pageSize: 2 })) {
      allBookings.push(b);
    }
    expect(allBookings.some((b) => b.id === created.id)).toBe(true);

    const summary = await client.payments.getSummary();
    expect(summary.currency).toBe('INR');
    expect(summary.grossRevenuePaise).toBeGreaterThan(0);

    // Locale formatting end-to-end on real API payload
    expect(formatINR(summary.grossRevenuePaise)).toMatch(/^₹[\d,]+\.\d{2}$/);
    expect(formatINRCompact(summary.grossRevenuePaise)).toContain('₹');
    expect(formatNumberIN(summary.totalBookings)).toBe(String(summary.totalBookings));
    expect(formatDateIST(created.checkIn)).toBe('15/01/2027');
    expect(formatDateTimeIST(created.createdAt)).toMatch(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/);
  });

  it('maps 401 AuthError, 400 ValidationError, and 404 NotFoundError with requestId', async () => {
    const badClient = createClient({ apiKey: 'wrong-key-value' });
    await expect(badClient.properties.list()).rejects.toSatisfy((err: unknown) => {
      return (
        err instanceof AuthError &&
        err.requestId.startsWith('req_') &&
        !err.message.includes('wrong-key-value')
      );
    });

    const client = createClient();
    await expect(
      client.availability.search({
        propertyId: 'prop_udaipur_palace',
        checkIn: '2027-01-05',
        checkOut: '2027-01-02',
        guests: 2,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(client.properties.get('prop_does_not_exist')).rejects.toSatisfy((err: unknown) => {
      return err instanceof NotFoundError && err.requestId.startsWith('req_');
    });
  });

  it('retries 429 and 500 responses and succeeds on subsequent attempt', async () => {
    const retryEvents: string[] = [];
    const client = createClient({
      hooks: {
        onRetry: (e) => retryEvents.push(e.reason),
      },
    });

    const after429 = await client.properties.get('prop_udaipur_palace', {
      headers: { 'x-mock-fault': '429:1' },
    });
    expect(after429.id).toBe('prop_udaipur_palace');

    const after500 = await client.properties.get('prop_jaipur_haveli', {
      headers: { 'x-mock-fault': '500:1' },
    });
    expect(after500.id).toBe('prop_jaipur_haveli');

    expect(retryEvents).toContain('HTTP 429');
    expect(retryEvents).toContain('HTTP 500');
  });

  it('does NOT retry non-idempotent POST without idempotencyKey', async () => {
    const retryEvents: string[] = [];
    const client = createClient({
      hooks: {
        onRetry: (e) => retryEvents.push(e.reason),
      },
    });

    await expect(
      client.bookings.create(
        {
          propertyId: 'prop_udaipur_palace',
          roomTypeId: 'rt_courtyard_chamber',
          guestId: 'gst_1001',
          checkIn: '2027-02-10',
          checkOut: '2027-02-12',
          guests: 2,
        },
        { headers: { 'x-mock-fault': '500:1' } },
      ),
    ).rejects.toBeInstanceOf(ServerError);
    expect(retryEvents).toHaveLength(0);
  });

  it('retries idempotent booking creation safely and produces exactly ONE booking', async () => {
    const client = createClient();
    const idempotencyKey = 'idem-double-retry-001';

    const before = await client.bookings.list({ pageSize: 100 });
    const countBefore = before.pagination.totalItems;

    const first = await client.bookings.create(
      {
        propertyId: 'prop_udaipur_palace',
        roomTypeId: 'rt_courtyard_chamber',
        guestId: 'gst_1001',
        checkIn: '2027-02-14',
        checkOut: '2027-02-16',
        guests: 2,
      },
      { idempotencyKey, headers: { 'x-mock-fault': '500:1' } },
    );

    const second = await client.bookings.create(
      {
        propertyId: 'prop_udaipur_palace',
        roomTypeId: 'rt_courtyard_chamber',
        guestId: 'gst_1001',
        checkIn: '2027-02-14',
        checkOut: '2027-02-16',
        guests: 2,
      },
      { idempotencyKey },
    );

    expect(second.id).toBe(first.id);
    const after = await client.bookings.list({ pageSize: 100 });
    expect(after.pagination.totalItems).toBe(countBefore + 1);
  });

  it('throws TimeoutError when request exceeds configured timeout', async () => {
    const client = createClient({ timeout: 60, retries: 0 });
    await expect(
      client.properties.list({}, { headers: { 'x-mock-fault': 'timeout:400' } }),
    ).rejects.toBeInstanceOf(TimeoutError);
  });
});
