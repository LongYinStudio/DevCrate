import { createEmptyRequestState, createKvRow, type RestRequestState } from './restClientUtils';

export interface RestClientPreset {
  id: string;
  labelKey: string;
  build: () => RestRequestState;
}

export const SAMPLE_CURL_SNIPPET = `curl -X POST 'https://api.example.com/v1/orders?notify=true' \\
  -H 'Authorization: Bearer devcrate_demo_token_2026' \\
  -H 'X-Request-Id: req-9001' \\
  -H 'Content-Type: application/json' \\
  --data-raw '{"sku":"PRO-PLAN","qty":2,"coupon":"DEV2026"}'`;

export const COMMON_HEADER_SUGGESTIONS: Array<[string, string]> = [
  ['Content-Type', 'application/json'],
  ['Accept', 'application/json'],
  ['User-Agent', 'DevCrate/0.7'],
  ['X-Request-Id', 'req-1001'],
  ['Cache-Control', 'no-cache'],
];

export const REST_CLIENT_PRESETS: RestClientPreset[] = [
  {
    id: 'mock-echo',
    labelKey: 'tools.restClient.presets.mockEcho',
    build: () =>
      createEmptyRequestState({
        method: 'POST',
        url: 'mock://echo/api/v1/orders',
        queryParams: [createKvRow('dryRun', 'true', true), createKvRow('region', 'cn-east', true)],
        headers: [createKvRow('X-Trace-Id', 'trace-8842', true)],
        auth: {
          type: 'bearer',
          bearerToken: 'devcrate_demo_token_2026',
          basicUsername: '',
          basicPassword: '',
          apiKeyName: 'X-API-Key',
          apiKeyValue: '',
          apiKeyIn: 'header',
        },
        bodyMode: 'json',
        bodyText: '{\n  "service": "payment-gateway",\n  "timeoutMs": 3000,\n  "items": ["item-a", "item-b"]\n}',
      }),
  },
  {
    id: 'local-health',
    labelKey: 'tools.restClient.presets.localHealth',
    build: () =>
      createEmptyRequestState({
        method: 'GET',
        url: 'http://127.0.0.1:3000/api/health',
        queryParams: [createKvRow('verbose', '1', true)],
        headers: [createKvRow('Accept', 'application/json', true)],
        bodyMode: 'none',
      }),
  },
  {
    id: 'httpbin-post',
    labelKey: 'tools.restClient.presets.httpbinPost',
    build: () =>
      createEmptyRequestState({
        method: 'POST',
        url: 'https://httpbin.org/anything',
        queryParams: [createKvRow('source', 'devcrate', true)],
        headers: [createKvRow('X-Client', 'DevCrate', true)],
        bodyMode: 'json',
        bodyText: '{\n  "hello": "world",\n  "timestamp": 1795900000\n}',
      }),
  },
];
