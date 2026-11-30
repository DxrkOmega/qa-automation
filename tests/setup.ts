import { beforeAll, afterEach, afterAll } from 'vitest';
import { server } from './msw/server';

// onUnhandledRequest: 'error' — запит до неописаної адреси не піде в мережу
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
