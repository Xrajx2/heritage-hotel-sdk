import type { TestProject } from 'vitest/node';
import { startMockServer } from '../../mock/server.mjs';

let instance: Awaited<ReturnType<typeof startMockServer>> | undefined;

export default async function setup(_project: TestProject) {
  const apiKey = 'integration-mock-key-01';
  instance = await startMockServer({ port: 0, host: '127.0.0.1', apiKey });

  process.env.TEST_MOCK_BASE_URL = instance.baseUrl;
  process.env.TEST_MOCK_API_KEY = apiKey;

  return async () => {
    if (instance) {
      await instance.close();
      instance = undefined;
    }
  };
}
