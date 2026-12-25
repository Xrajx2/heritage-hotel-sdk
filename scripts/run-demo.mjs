/**
 * Interactive 5-minute demo runner for the PUBLISHED @xrajx2/heritage-hotel-sdk package.
 *
 * Zero external dependencies. Works on Windows PowerShell, macOS, and Linux.
 * Usage:
 *   npm run demo
 *   node scripts/run-demo.mjs --no-pause
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { pathToFileURL } from 'node:url';
import { startMockServer } from '../mock/server.mjs';

const PKG_NAME = '@xrajx2/heritage-hotel-sdk';
const PKG_SPEC = `${PKG_NAME}@0.1.0`;
const NO_PAUSE = process.argv.includes('--no-pause');
const KEEP_TEMP = process.argv.includes('--keep-temp');
const INTERACTIVE = !NO_PAUSE && Boolean(process.stdin.isTTY && process.stdout.isTTY);

const LINE = '═'.repeat(68);
const SUBLINE = '─'.repeat(68);

function heading(step, title) {
  console.log('');
  console.log(LINE);
  console.log(`  [${step}] ${title}`);
  console.log(LINE);
}

async function pause(rl, nextLabel) {
  if (!INTERACTIVE || !rl) {
    console.log(`\n  → Continuing to: ${nextLabel}`);
    return;
  }
  await rl.question(`\n  Press Enter to continue to ${nextLabel}...`);
}

function runNpm(args, cwd) {
  const isWin = process.platform === 'win32';
  const result = isWin
    ? spawnSync(`npm.cmd ${args.join(' ')}`, {
        cwd,
        encoding: 'utf8',
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
    : spawnSync('npm', args, {
        cwd,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
  if (result.status !== 0) {
    const details = (result.stderr || result.stdout || '').trim();
    throw new Error(`npm ${args.join(' ')} failed (exit ${result.status}):\n${details}`);
  }
  return result.stdout.trim();
}

function resolveInstalledPackage(searchDir) {
  try {
    const req = createRequire(path.join(searchDir, 'package.json'));
    const entryPath = req.resolve(PKG_NAME);
    return { req, entryPath };
  } catch {
    return null;
  }
}

async function loadPublishedSdk() {
  // Reuse package if user already ran `npm install @xrajx2/heritage-hotel-sdk` in cwd.
  const cwdFound = resolveInstalledPackage(process.cwd());
  if (cwdFound) {
    return { ...cwdFound, installDir: process.cwd(), tempDir: null };
  }

  // Otherwise install the published npm package into a clean temp folder.
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heritage-hotel-sdk-demo-'));
  console.log(`  Installing published package ${PKG_SPEC} in clean temp folder:`);
  console.log(`  ${tempDir}`);
  fs.writeFileSync(
    path.join(tempDir, 'package.json'),
    JSON.stringify({ name: 'heritage-hotel-sdk-demo', private: true, type: 'module' }, null, 2),
  );
  runNpm(['install', '--no-audit', '--no-fund', PKG_SPEC], tempDir);

  const pkgDir = path.join(tempDir, 'node_modules', '@xrajx2', 'heritage-hotel-sdk');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  const esmMain = pkgJson.exports?.['.']?.import?.default ?? pkgJson.module ?? pkgJson.main;
  const esmLocale = pkgJson.exports?.['./locale']?.import?.default ?? './dist/locale/index.js';
  const esm = await import(pathToFileURL(path.resolve(pkgDir, esmMain)).href);
  const locale = await import(pathToFileURL(path.resolve(pkgDir, esmLocale)).href);
  const req = createRequire(path.join(tempDir, 'package.json'));
  const cjs = req(PKG_NAME);

  return { esm, cjs, locale, version: pkgJson.version, installDir: tempDir, tempDir };
}

async function main() {
  const rl = INTERACTIVE
    ? readline.createInterface({ input: process.stdin, output: process.stdout })
    : null;
  let mock = null;
  let tempDir = null;

  try {
    heading('1/6', 'Start Mock Server & Load Published npm Package');
    const loaded = await loadPublishedSdk();
    tempDir = loaded.tempDir;

    let esm;
    let cjs;
    let locale;
    let version = loaded.version;
    if (loaded.esm) {
      ({ esm, cjs, locale } = loaded);
    } else {
      esm = await import(pathToFileURL(loaded.entryPath).href);
      cjs = loaded.req(PKG_NAME);
      const localePath = loaded.req.resolve(`${PKG_NAME}/locale`);
      locale = await import(pathToFileURL(localePath).href);
      version = cjs.version ?? '0.1.0';
    }

    const apiKey = process.env.HOTEL_API_KEY ?? 'mock-dev-key-placeholder';
    mock = await startMockServer({ port: 0, host: '127.0.0.1', apiKey });

    console.log(`  Package      : ${PKG_NAME}@${version} (ESM + CJS verified)`);
    console.log(`  Install path : ${loaded.installDir}`);
    console.log(`  Mock API URL : ${mock.baseUrl}`);
    console.log(`  CJS check    : HotelClient=${typeof cjs.HotelClient}`);
    await pause(rl, '2/6 Search Availability');

    const { HotelClient, AuthError, NotFoundError, RateLimitError, ValidationError } = esm;
    const {
      allocatePaise,
      calculateGST,
      calculateNights,
      formatDateIST,
      formatDateTimeIST,
      formatINR,
      formatINRCompact,
      formatNumberIN,
      formatPercentIN,
      istDateToUTC,
      parseINR,
    } = locale;

    const client = new HotelClient({
      apiKey,
      baseUrl: mock.baseUrl,
      retries: { maxRetries: 2, baseDelayMs: 50, maxDelayMs: 500, jitterFactor: 0.2 },
      hooks: {
        onRetry: (event) => {
          console.log(
            `  [hook:retry] ${event.method} ${event.path} attempt=${event.nextAttempt} delayMs=${event.delayMs} reason=${event.reason}`,
          );
        },
        onError: (event) => {
          console.log(
            `  [hook:error] ${event.errorName} (${event.errorCode}) requestId=${event.requestId}`,
          );
        },
      },
    });

    heading('2/6', 'Search Availability (DD/MM/YYYY Safe Stay Dates)');
    const availability = await client.availability.search({
      propertyId: 'prop_udaipur_palace',
      checkIn: '30/12/2026',
      checkOut: '02/01/2027',
      guests: 2,
    });
    console.log(
      `  Property : ${availability.propertyId} (${formatDateIST(availability.checkIn)} → ${formatDateIST(availability.checkOut)}, ${availability.nights} nights)`,
    );
    console.log(SUBLINE);
    for (const item of availability.results) {
      console.log(
        `  - ${item.roomType.name}: ${item.availableCount} available | Nightly ${formatINR(item.nightlyRatePaise)} | Total incl. GST ${formatINR(item.totalPaise)} (${formatINRCompact(item.totalPaise)})`,
      );
    }
    await pause(rl, '3/6 Create Idempotent Booking');

    heading('3/6', 'Create Booking (Idempotency-Key + GST + IST)');
    const guest = await client.guests.create({
      fullName: 'Ananya Joshi',
      email: 'ananya.joshi@example.in',
      phone: '+91-9876543210',
      city: 'Ahmedabad',
    });

    const idempotencyKey = `demo-booking-${Date.now()}`;
    const bookingInput = {
      propertyId: 'prop_udaipur_palace',
      roomTypeId: 'rt_maharaja_suite',
      guestId: guest.id,
      checkIn: '30/12/2026',
      checkOut: '02/01/2027',
      guests: 2,
      ratePlanId: 'rp_royal_bb',
      specialRequests: 'Lakeview floor and vegetarian Rajasthani thali',
    };
    const booking = await client.bookings.create(bookingInput, { idempotencyKey });
    const replay = await client.bookings.create(bookingInput, { idempotencyKey });

    console.log(`  Booking ID       : ${booking.id}`);
    console.log(`  Idempotent replay: same ID returned = ${replay.id === booking.id}`);
    console.log(
      `  Stay (IST dates) : ${formatDateIST(booking.checkIn)} → ${formatDateIST(booking.checkOut)}`,
    );
    console.log(`  Created at (IST) : ${formatDateTimeIST(booking.createdAt)}`);
    console.log(`  Subtotal         : ${formatINR(booking.subtotalPaise)}`);
    console.log(
      `  GST (${booking.gst.gstRatePercent}%)        : CGST ${formatINR(booking.gst.cgstPaise)} + SGST ${formatINR(booking.gst.sgstPaise)} = ${formatINR(booking.gst.totalGstPaise)}`,
    );
    console.log(
      `  Grand Total      : ${formatINR(booking.totalPaise)} (${formatINRCompact(booking.totalPaise)})`,
    );
    await pause(rl, '4/6 India-Locale Formatting');

    heading('4/6', 'India-Locale Formatting (₹ Lakh/Crore, GST, IST, i18n)');
    const gst = calculateGST(12_600_000, 18);
    console.log(`  Standard INR     : ${formatINR(123_456_750)}`);
    console.log(`  Compact (en)     : ${formatINRCompact(123_500_000)}`);
    console.log(`  Compact (hi)     : ${formatINRCompact(123_500_000, { locale: 'hi' })}`);
    console.log(`  Compact (gu)     : ${formatINRCompact(1_200_000_000, { locale: 'gu' })}`);
    console.log(`  Parsed INR       : ${parseINR('₹12,34,567.50')} paise`);
    console.log(
      `  GST Split (18%)  : CGST ${formatINR(gst.cgstPaise)} + SGST ${formatINR(gst.sgstPaise)} = ${formatINR(gst.totalGstPaise)}`,
    );
    console.log(`  Allocate ₹1 / 3  : [${allocatePaise(100, 3).join(', ')}] paise`);
    console.log(`  New Year UTC→IST : ${formatDateTimeIST('2026-12-31T18:30:00.000Z')}`);
    console.log(`  IST→UTC          : ${istDateToUTC('01/01/2027 00:00')}`);
    console.log(`  Stay nights      : ${calculateNights('30/12/2026', '02/01/2027')}`);
    console.log(`  Indian grouping  : ${formatNumberIN(12_345_678)}`);
    console.log(`  Occupancy %      : ${formatPercentIN(86.45)}`);
    await pause(rl, '5/6 Error Handling & Automatic Retry');

    heading('5/6', 'Typed Error & Automatic Retry (PII-Safe Hooks)');
    console.log('  a) Injecting transient HTTP 429 on GET /properties/prop_jaipur_haveli:');
    const recovered = await client.properties.get('prop_jaipur_haveli', {
      headers: { 'x-mock-fault': '429:1' },
    });
    console.log(`  Recovered after retry: ${recovered.name}`);

    console.log('\n  b) Requesting missing resource GET /properties/prop_unknown:');
    try {
      await client.properties.get('prop_unknown');
    } catch (err) {
      if (err instanceof NotFoundError) {
        console.log(`  Caught NotFoundError (requestId=${err.requestId}): ${err.message}`);
      } else if (err instanceof AuthError || err instanceof ValidationError) {
        console.log(`  Caught client error: ${err.message}`);
      } else if (err instanceof RateLimitError) {
        console.log(`  Still rate limited; wait ${err.retryAfterMs}ms`);
      } else {
        throw err;
      }
    }
    await pause(rl, '6/6 Summary');

    heading('6/6', 'Summary');
    console.log(`  Published package : https://www.npmjs.com/package/${PKG_NAME}`);
    console.log('  Live TypeDoc site : https://xrajx2.github.io/heritage-hotel-sdk/');
    console.log('  GitHub repository : https://github.com/Xrajx2/heritage-hotel-sdk');
    console.log(
      '  Release v0.1.0    : https://github.com/Xrajx2/heritage-hotel-sdk/releases/tag/v0.1.0',
    );
    console.log('  Smoke test status : PASS (ESM + CJS + live mock API + India locale)');
    console.log('\n  Demo completed cleanly.\n');
  } finally {
    if (rl) {
      rl.close();
    }
    if (mock) {
      await mock.close();
    }
    if (tempDir && !KEEP_TEMP) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }
}

main().catch((err) => {
  console.error('\nDemo FAILED:', err);
  process.exit(1);
});
