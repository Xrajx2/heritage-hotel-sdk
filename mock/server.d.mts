export interface MockServerInstance {
  port: number;
  host: string;
  baseUrl: string;
  apiKey: string;
  close: () => Promise<void>;
}

export function startMockServer(options?: {
  port?: number;
  host?: string;
  apiKey?: string;
}): Promise<MockServerInstance>;
