import http from 'node:http';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createSeedData } from './data.mjs';

const DEFAULT_PORT = 4010;
const DEFAULT_HOST = '127.0.0.1';
const DEFAULT_API_KEY = 'mock-dev-key-placeholder';

function generateRequestId() {
  return `req_${crypto.randomBytes(6).toString('hex')}`;
}

function sendJson(res, statusCode, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    ...headers,
  });
  res.end(payload);
}

function sendError(res, statusCode, code, message, requestId, details, extraHeaders = {}) {
  sendJson(
    res,
    statusCode,
    {
      error: {
        code,
        message,
        requestId,
        timestamp: new Date().toISOString(),
        ...(details ? { details } : {}),
      },
    },
    { 'x-request-id': requestId, ...extraHeaders },
  );
}

function parseDateOnlyToMs(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return dt.getTime();
}

function calcNights(checkIn, checkOut) {
  const start = parseDateOnlyToMs(checkIn);
  const end = parseDateOnlyToMs(checkOut);
  if (start === null || end === null || end <= start) {
    return null;
  }
  return Math.round((end - start) / 86_400_000);
}

function calcGst(subtotalPaise, gstRatePercent) {
  const totalGstPaise = Math.round((subtotalPaise * gstRatePercent) / 100);
  const cgstPaise = Math.floor(totalGstPaise / 2);
  const sgstPaise = totalGstPaise - cgstPaise;
  return {
    gstRatePercent,
    cgstPaise,
    sgstPaise,
    totalGstPaise,
  };
}

function paginate(items, url) {
  const page = Math.max(1, Number.parseInt(url.searchParams.get('page') ?? '1', 10) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number.parseInt(url.searchParams.get('pageSize') ?? '10', 10) || 10),
  );
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const start = (page - 1) * pageSize;
  const data = items.slice(start, start + pageSize);
  return {
    data,
    pagination: {
      page,
      pageSize,
      totalItems,
      totalPages,
      hasNextPage: page < totalPages,
    },
  };
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    return {};
  }
  return JSON.parse(raw);
}

export function createMockServer(options = {}) {
  const expectedApiKey = options.apiKey ?? process.env.MOCK_API_KEY ?? DEFAULT_API_KEY;
  const state = createSeedData();
  const idempotencyStore = new Map();
  const faultCounters = new Map();
  let bookingSeq = state.bookings.length + 1;
  let guestSeq = 1000 + state.guests.length + 1;

  function maybeInjectFault(req, res, requestId) {
    const faultHeader = req.headers['x-mock-fault'];
    if (!faultHeader || typeof faultHeader !== 'string') {
      return false;
    }
    const [kind, failTimesRaw] = faultHeader.split(':');
    const failTimes = Number.parseInt(failTimesRaw ?? '1', 10);
    const idempotencyKey =
      typeof req.headers['idempotency-key'] === 'string' ? req.headers['idempotency-key'] : '';
    const counterKey = `${req.method}:${req.url}:${kind}:${idempotencyKey}`;
    const seen = faultCounters.get(counterKey) ?? 0;

    if (kind === 'timeout') {
      const delayMs = Number.isFinite(failTimes) && failTimes > 0 ? failTimes : 2000;
      setTimeout(() => {
        if (!res.writableEnded) {
          sendJson(res, 200, { delayed: true }, { 'x-request-id': requestId });
        }
      }, delayMs);
      return true;
    }

    if (seen < (Number.isFinite(failTimes) ? failTimes : 1)) {
      faultCounters.set(counterKey, seen + 1);
      if (kind === '429') {
        sendError(
          res,
          429,
          'RATE_LIMITED',
          'Too many requests. Please retry shortly.',
          requestId,
          { attempt: seen + 1 },
          { 'retry-after': '0' },
        );
        return true;
      }
      if (kind === '500') {
        sendError(
          res,
          500,
          'INTERNAL_ERROR',
          'Simulated upstream server failure.',
          requestId,
          { attempt: seen + 1 },
        );
        return true;
      }
    }
    return false;
  }

  const server = http.createServer(async (req, res) => {
    const requestId = generateRequestId();
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? '127.0.0.1'}`);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    const method = (req.method ?? 'GET').toUpperCase();

    if (pathname === '/v1/health' && method === 'GET') {
      sendJson(
        res,
        200,
        { status: 'ok', version: '0.1.0', timestamp: new Date().toISOString() },
        { 'x-request-id': requestId },
      );
      return;
    }

    if (!pathname.startsWith('/v1/')) {
      sendError(res, 404, 'NOT_FOUND', `Route ${method} ${pathname} not found`, requestId);
      return;
    }

    const apiKey = req.headers['x-api-key'];
    if (typeof apiKey !== 'string' || apiKey !== expectedApiKey) {
      sendError(res, 401, 'UNAUTHORIZED', 'Invalid or missing API key.', requestId);
      return;
    }

    if (maybeInjectFault(req, res, requestId)) {
      return;
    }

    const route = pathname.slice(3); // strip '/v1'

    try {
      // GET /properties
      if (route === '/properties' && method === 'GET') {
        const city = url.searchParams.get('city')?.toLowerCase();
        const stateFilter = url.searchParams.get('state')?.toLowerCase();
        const filtered = state.properties.filter((p) => {
          if (city && p.city.toLowerCase() !== city) return false;
          if (stateFilter && p.state.toLowerCase() !== stateFilter) return false;
          return true;
        });
        sendJson(res, 200, paginate(filtered, url), { 'x-request-id': requestId });
        return;
      }

      // GET /properties/:propertyId
      const propMatch = route.match(/^\/properties\/([^/]+)$/);
      if (propMatch && method === 'GET') {
        const property = state.properties.find((p) => p.id === propMatch[1]);
        if (!property) {
          sendError(res, 404, 'NOT_FOUND', `Property ${propMatch[1]} not found`, requestId);
          return;
        }
        sendJson(res, 200, property, { 'x-request-id': requestId });
        return;
      }

      // GET /properties/:propertyId/room-types
      const rtMatch = route.match(/^\/properties\/([^/]+)\/room-types$/);
      if (rtMatch && method === 'GET') {
        const property = state.properties.find((p) => p.id === rtMatch[1]);
        if (!property) {
          sendError(res, 404, 'NOT_FOUND', `Property ${rtMatch[1]} not found`, requestId);
          return;
        }
        const data = state.roomTypes.filter((rt) => rt.propertyId === property.id);
        sendJson(res, 200, { data }, { 'x-request-id': requestId });
        return;
      }

      // GET /properties/:propertyId/rooms
      const roomsMatch = route.match(/^\/properties\/([^/]+)\/rooms$/);
      if (roomsMatch && method === 'GET') {
        const property = state.properties.find((p) => p.id === roomsMatch[1]);
        if (!property) {
          sendError(res, 404, 'NOT_FOUND', `Property ${roomsMatch[1]} not found`, requestId);
          return;
        }
        const roomTypeId = url.searchParams.get('roomTypeId');
        const filtered = state.rooms.filter(
          (r) => r.propertyId === property.id && (!roomTypeId || r.roomTypeId === roomTypeId),
        );
        sendJson(res, 200, paginate(filtered, url), { 'x-request-id': requestId });
        return;
      }

      // GET /properties/:propertyId/rooms/:roomId
      const roomMatch = route.match(/^\/properties\/([^/]+)\/rooms\/([^/]+)$/);
      if (roomMatch && method === 'GET') {
        const room = state.rooms.find((r) => r.propertyId === roomMatch[1] && r.id === roomMatch[2]);
        if (!room) {
          sendError(res, 404, 'NOT_FOUND', `Room ${roomMatch[2]} not found`, requestId);
          return;
        }
        sendJson(res, 200, room, { 'x-request-id': requestId });
        return;
      }

      // GET /availability/search
      if (route === '/availability/search' && method === 'GET') {
        const propertyId = url.searchParams.get('propertyId');
        const checkIn = url.searchParams.get('checkIn');
        const checkOut = url.searchParams.get('checkOut');
        const guests = Number.parseInt(url.searchParams.get('guests') ?? '0', 10);

        if (!propertyId || !checkIn || !checkOut || !Number.isInteger(guests) || guests < 1) {
          sendError(
            res,
            400,
            'VALIDATION_ERROR',
            'propertyId, checkIn, checkOut, and positive integer guests are required.',
            requestId,
          );
          return;
        }
        const nights = calcNights(checkIn, checkOut);
        if (nights === null) {
          sendError(
            res,
            400,
            'VALIDATION_ERROR',
            'checkOut must be a valid YYYY-MM-DD date after checkIn.',
            requestId,
          );
          return;
        }
        const property = state.properties.find((p) => p.id === propertyId);
        if (!property) {
          sendError(res, 404, 'NOT_FOUND', `Property ${propertyId} not found`, requestId);
          return;
        }
        const results = state.roomTypes
          .filter((rt) => rt.propertyId === propertyId && rt.maxOccupancy >= guests)
          .map((rt) => {
            const availableCount = state.rooms.filter(
              (r) =>
                r.propertyId === propertyId &&
                r.roomTypeId === rt.id &&
                r.status === 'available',
            ).length;
            const totalBasePaise = rt.baseRatePaise * nights;
            const gst = calcGst(totalBasePaise, rt.gstRatePercent);
            return {
              roomType: rt,
              availableCount,
              nightlyRatePaise: rt.baseRatePaise,
              nights,
              totalBasePaise,
              gstPaise: gst.totalGstPaise,
              totalPaise: totalBasePaise + gst.totalGstPaise,
            };
          });
        sendJson(
          res,
          200,
          { propertyId, checkIn, checkOut, guests, nights, results },
          { 'x-request-id': requestId },
        );
        return;
      }

      // GET /properties/:propertyId/rates
      const ratesMatch = route.match(/^\/properties\/([^/]+)\/rates$/);
      if (ratesMatch && method === 'GET') {
        const property = state.properties.find((p) => p.id === ratesMatch[1]);
        if (!property) {
          sendError(res, 404, 'NOT_FOUND', `Property ${ratesMatch[1]} not found`, requestId);
          return;
        }
        const roomTypeId = url.searchParams.get('roomTypeId');
        const data = state.ratePlans.filter(
          (rp) => rp.propertyId === property.id && (!roomTypeId || rp.roomTypeId === roomTypeId),
        );
        sendJson(res, 200, { data }, { 'x-request-id': requestId });
        return;
      }

      // POST /rates/quote
      if (route === '/rates/quote' && method === 'POST') {
        const body = await readJsonBody(req);
        const nights = calcNights(body.checkIn, body.checkOut);
        if (!body.propertyId || !body.roomTypeId || nights === null || !(body.guests >= 1)) {
          sendError(res, 400, 'VALIDATION_ERROR', 'Invalid rate quote request payload.', requestId);
          return;
        }
        const roomType = state.roomTypes.find(
          (rt) => rt.propertyId === body.propertyId && rt.id === body.roomTypeId,
        );
        if (!roomType) {
          sendError(res, 404, 'NOT_FOUND', `Room type ${body.roomTypeId} not found`, requestId);
          return;
        }
        const ratePlan = body.ratePlanId
          ? state.ratePlans.find((rp) => rp.id === body.ratePlanId)
          : undefined;
        const nightlyRatePaise = ratePlan ? ratePlan.nightlyRatePaise : roomType.baseRatePaise;
        const gstRatePercent = ratePlan ? ratePlan.gstRatePercent : roomType.gstRatePercent;
        const subtotalPaise = nightlyRatePaise * nights;
        const gst = calcGst(subtotalPaise, gstRatePercent);
        sendJson(
          res,
          200,
          {
            propertyId: body.propertyId,
            roomTypeId: body.roomTypeId,
            ...(ratePlan ? { ratePlanId: ratePlan.id } : {}),
            nights,
            nightlyRatePaise,
            subtotalPaise,
            gst,
            totalPaise: subtotalPaise + gst.totalGstPaise,
            quotedAt: new Date().toISOString(),
          },
          { 'x-request-id': requestId },
        );
        return;
      }

      // GET /bookings
      if (route === '/bookings' && method === 'GET') {
        const propertyId = url.searchParams.get('propertyId');
        const status = url.searchParams.get('status');
        const filtered = state.bookings.filter((b) => {
          if (propertyId && b.propertyId !== propertyId) return false;
          if (status && b.status !== status) return false;
          return true;
        });
        sendJson(res, 200, paginate(filtered, url), { 'x-request-id': requestId });
        return;
      }

      // POST /bookings
      if (route === '/bookings' && method === 'POST') {
        const idempotencyKey =
          typeof req.headers['idempotency-key'] === 'string'
            ? req.headers['idempotency-key'].trim()
            : '';
        if (idempotencyKey && idempotencyStore.has(idempotencyKey)) {
          sendJson(res, 201, idempotencyStore.get(idempotencyKey), {
            'x-request-id': requestId,
            'idempotency-replayed': 'true',
          });
          return;
        }
        const body = await readJsonBody(req);
        const nights = calcNights(body.checkIn, body.checkOut);
        if (
          !body.propertyId ||
          !body.roomTypeId ||
          !body.guestId ||
          nights === null ||
          !Number.isInteger(body.guests) ||
          body.guests < 1
        ) {
          sendError(
            res,
            400,
            'VALIDATION_ERROR',
            'propertyId, roomTypeId, guestId, valid checkIn/checkOut dates, and positive integer guests are required.',
            requestId,
          );
          return;
        }
        const roomType = state.roomTypes.find(
          (rt) => rt.propertyId === body.propertyId && rt.id === body.roomTypeId,
        );
        if (!roomType) {
          sendError(res, 404, 'NOT_FOUND', `Room type ${body.roomTypeId} not found`, requestId);
          return;
        }
        const guest = state.guests.find((g) => g.id === body.guestId);
        if (!guest) {
          sendError(res, 404, 'NOT_FOUND', `Guest ${body.guestId} not found`, requestId);
          return;
        }
        const ratePlan = body.ratePlanId
          ? state.ratePlans.find((rp) => rp.id === body.ratePlanId)
          : undefined;
        const nightlyRatePaise = ratePlan ? ratePlan.nightlyRatePaise : roomType.baseRatePaise;
        const gstRatePercent = ratePlan ? ratePlan.gstRatePercent : roomType.gstRatePercent;
        const subtotalPaise = nightlyRatePaise * nights;
        const gst = calcGst(subtotalPaise, gstRatePercent);
        const assignedRoom = state.rooms.find(
          (r) => r.propertyId === body.propertyId && r.roomTypeId === body.roomTypeId,
        );
        const now = new Date().toISOString();
        const booking = {
          id: `bkg_2026_${String(bookingSeq++).padStart(4, '0')}`,
          propertyId: body.propertyId,
          roomTypeId: body.roomTypeId,
          ...(assignedRoom ? { roomId: assignedRoom.id } : {}),
          guestId: body.guestId,
          checkIn: body.checkIn,
          checkOut: body.checkOut,
          guests: body.guests,
          status: 'confirmed',
          nights,
          subtotalPaise,
          gst,
          totalPaise: subtotalPaise + gst.totalGstPaise,
          currency: 'INR',
          ...(body.specialRequests ? { specialRequests: body.specialRequests } : {}),
          createdAt: now,
          updatedAt: now,
        };
        state.bookings.push(booking);
        if (idempotencyKey) {
          idempotencyStore.set(idempotencyKey, booking);
        }
        sendJson(res, 201, booking, { 'x-request-id': requestId });
        return;
      }

      // GET / PATCH /bookings/:bookingId
      const bookingMatch = route.match(/^\/bookings\/([^/]+)$/);
      if (bookingMatch) {
        const booking = state.bookings.find((b) => b.id === bookingMatch[1]);
        if (!booking) {
          sendError(res, 404, 'NOT_FOUND', `Booking ${bookingMatch[1]} not found`, requestId);
          return;
        }
        if (method === 'GET') {
          sendJson(res, 200, booking, { 'x-request-id': requestId });
          return;
        }
        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const nextCheckIn = body.checkIn ?? booking.checkIn;
          const nextCheckOut = body.checkOut ?? booking.checkOut;
          const nights = calcNights(nextCheckIn, nextCheckOut);
          if (nights === null) {
            sendError(
              res,
              400,
              'VALIDATION_ERROR',
              'checkOut must be a valid YYYY-MM-DD date after checkIn.',
              requestId,
            );
            return;
          }
          const roomType = state.roomTypes.find((rt) => rt.id === booking.roomTypeId);
          const subtotalPaise = roomType.baseRatePaise * nights;
          const gst = calcGst(subtotalPaise, roomType.gstRatePercent);
          booking.checkIn = nextCheckIn;
          booking.checkOut = nextCheckOut;
          booking.nights = nights;
          if (body.guests !== undefined) {
            booking.guests = body.guests;
          }
          if (body.specialRequests !== undefined) {
            booking.specialRequests = body.specialRequests;
          }
          booking.subtotalPaise = subtotalPaise;
          booking.gst = gst;
          booking.totalPaise = subtotalPaise + gst.totalGstPaise;
          booking.status = 'modified';
          booking.updatedAt = new Date().toISOString();
          sendJson(res, 200, booking, { 'x-request-id': requestId });
          return;
        }
      }

      // POST /bookings/:bookingId/cancel
      const cancelMatch = route.match(/^\/bookings\/([^/]+)\/cancel$/);
      if (cancelMatch && method === 'POST') {
        const booking = state.bookings.find((b) => b.id === cancelMatch[1]);
        if (!booking) {
          sendError(res, 404, 'NOT_FOUND', `Booking ${cancelMatch[1]} not found`, requestId);
          return;
        }
        const body = await readJsonBody(req);
        booking.status = 'cancelled';
        if (body.reason) {
          booking.cancellationReason = body.reason;
        }
        booking.updatedAt = new Date().toISOString();
        sendJson(res, 200, booking, { 'x-request-id': requestId });
        return;
      }

      // GET /guests
      if (route === '/guests' && method === 'GET') {
        const q = url.searchParams.get('query')?.toLowerCase();
        const filtered = q
          ? state.guests.filter(
              (g) =>
                g.fullName.toLowerCase().includes(q) ||
                g.email.toLowerCase().includes(q) ||
                (g.city && g.city.toLowerCase().includes(q)),
            )
          : state.guests;
        sendJson(res, 200, paginate(filtered, url), { 'x-request-id': requestId });
        return;
      }

      // POST /guests
      if (route === '/guests' && method === 'POST') {
        const body = await readJsonBody(req);
        if (!body.fullName || !body.email || !body.phone) {
          sendError(
            res,
            400,
            'VALIDATION_ERROR',
            'fullName, email, and phone are required.',
            requestId,
          );
          return;
        }
        const guest = {
          id: `gst_${guestSeq++}`,
          fullName: body.fullName,
          email: body.email,
          phone: body.phone,
          nationality: body.nationality ?? 'IN',
          ...(body.city ? { city: body.city } : {}),
          createdAt: new Date().toISOString(),
        };
        state.guests.push(guest);
        sendJson(res, 201, guest, { 'x-request-id': requestId });
        return;
      }

      // GET /guests/:guestId
      const guestMatch = route.match(/^\/guests\/([^/]+)$/);
      if (guestMatch && method === 'GET') {
        const guest = state.guests.find((g) => g.id === guestMatch[1]);
        if (!guest) {
          sendError(res, 404, 'NOT_FOUND', `Guest ${guestMatch[1]} not found`, requestId);
          return;
        }
        sendJson(res, 200, guest, { 'x-request-id': requestId });
        return;
      }

      // GET /payments/summary
      if (route === '/payments/summary' && method === 'GET') {
        const propertyId = url.searchParams.get('propertyId');
        const fromDate = url.searchParams.get('fromDate');
        const toDate = url.searchParams.get('toDate');
        if (fromDate && parseDateOnlyToMs(fromDate) === null) {
          sendError(res, 400, 'VALIDATION_ERROR', 'fromDate must be YYYY-MM-DD', requestId);
          return;
        }
        if (toDate && parseDateOnlyToMs(toDate) === null) {
          sendError(res, 400, 'VALIDATION_ERROR', 'toDate must be YYYY-MM-DD', requestId);
          return;
        }
        const filtered = state.bookings.filter((b) => {
          if (propertyId && b.propertyId !== propertyId) return false;
          if (fromDate && b.checkIn < fromDate) return false;
          if (toDate && b.checkOut > toDate) return false;
          return true;
        });
        const active = filtered.filter((b) => b.status !== 'cancelled');
        const cancelledBookings = filtered.filter((b) => b.status === 'cancelled').length;
        const grossRevenuePaise = active.reduce((sum, b) => sum + b.totalPaise, 0);
        const gstCollectedPaise = active.reduce((sum, b) => sum + b.gst.totalGstPaise, 0);
        const netRevenuePaise = grossRevenuePaise - gstCollectedPaise;
        const averageBookingValuePaise =
          active.length > 0 ? Math.round(grossRevenuePaise / active.length) : 0;

        const propertyMap = new Map();
        for (const b of active) {
          const prop = state.properties.find((p) => p.id === b.propertyId);
          const entry = propertyMap.get(b.propertyId) ?? {
            propertyId: b.propertyId,
            propertyName: prop ? prop.name : b.propertyId,
            bookingCount: 0,
            grossRevenuePaise: 0,
            gstCollectedPaise: 0,
          };
          entry.bookingCount += 1;
          entry.grossRevenuePaise += b.totalPaise;
          entry.gstCollectedPaise += b.gst.totalGstPaise;
          propertyMap.set(b.propertyId, entry);
        }

        sendJson(
          res,
          200,
          {
            currency: 'INR',
            totalBookings: filtered.length,
            confirmedBookings: active.length,
            cancelledBookings,
            grossRevenuePaise,
            gstCollectedPaise,
            netRevenuePaise,
            averageBookingValuePaise,
            byProperty: Array.from(propertyMap.values()),
            generatedAt: new Date().toISOString(),
          },
          { 'x-request-id': requestId },
        );
        return;
      }

      sendError(res, 404, 'NOT_FOUND', `Route ${method} ${pathname} not found`, requestId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unexpected server error';
      sendError(res, 400, 'BAD_REQUEST', message, requestId);
    }
  });

  return server;
}

export async function startMockServer(options = {}) {
  const port = options.port ?? Number.parseInt(process.env.MOCK_PORT ?? String(DEFAULT_PORT), 10);
  const host = options.host ?? process.env.MOCK_HOST ?? DEFAULT_HOST;
  const server = createMockServer(options);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });

  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  const baseUrl = `http://${host}:${actualPort}/v1`;

  return {
    server,
    port: actualPort,
    host,
    baseUrl,
    apiKey: options.apiKey ?? process.env.MOCK_API_KEY ?? DEFAULT_API_KEY,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  startMockServer()
    .then((instance) => {
      console.log(`Heritage Hotel Group Mock API listening at ${instance.baseUrl}`);
      console.log('Set X-API-Key to the MOCK_API_KEY value (default: mock-dev-key-placeholder)');
      const shutdown = () => {
        instance.close().then(() => process.exit(0));
      };
      process.on('SIGINT', shutdown);
      process.on('SIGTERM', shutdown);
    })
    .catch((err) => {
      console.error('Failed to start mock server:', err);
      process.exit(1);
    });
}
