import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { startMockServer } from '../mock/server.mjs';

const require = createRequire(import.meta.url);
const pkgName = process.env.SMOKE_PACKAGE_SPEC ?? '@xrajx2/heritage-hotel-sdk';

async function main() {
  const apiKey = 'smoke-test-mock-key';
  const mock = await startMockServer({ port: 0, host: '127.0.0.1', apiKey });

  try {
    // 1) ESM import check
    const esm = await import(pkgName);
    assert.equal(typeof esm.HotelClient, 'function', 'ESM HotelClient must be a constructor');
    assert.equal(esm.formatINR(123456750), '₹12,34,567.50');
    assert.equal(esm.formatINRCompact(123500000), '₹12.35 lakh');
    assert.equal(esm.formatDateTimeIST('2026-12-31T18:30:00.000Z'), '01/01/2027 00:00');

    // 2) CJS require check
    const cjs = require(pkgName);
    assert.equal(typeof cjs.HotelClient, 'function', 'CJS HotelClient must be a constructor');
    assert.equal(cjs.formatINR(10000000), '₹1,00,000.00');

    // 3) Live request check against mock server
    const seenHooks = [];
    const client = new esm.HotelClient({
      apiKey,
      baseUrl: mock.baseUrl,
      hooks: {
        onResponse: (e) => seenHooks.push(e.status),
      },
    });

    const props = await client.properties.list({ page: 1, pageSize: 2 });
    assert.equal(props.data.length, 2, 'Expected 2 properties on page 1');

    const avail = await client.availability.search({
      propertyId: 'prop_udaipur_palace',
      checkIn: '30/12/2026',
      checkOut: '02/01/2027',
      guests: 2,
    });
    assert.equal(avail.nights, 3, 'Expected 3 nights');
    assert.ok(avail.results.length > 0, 'Expected availability results');
    assert.deepEqual(seenHooks, [200, 200], 'Expected onResponse hooks for both requests');

    console.log(
      `Smoke test PASSED for ${pkgName} (ESM + CJS + live mock API + India locale formatting).`,
    );
  } finally {
    await mock.close();
  }
}

main().catch((err) => {
  console.error('Smoke test FAILED:', err);
  process.exit(1);
});
