import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

export const RATE_URL = 'https://api.example.com/rate';
export const QUOTE_URL = 'https://api.example.com/quote';

export const handlers = [
  http.get(RATE_URL, () => HttpResponse.json({ rate: 41.25 })),
  http.get(QUOTE_URL, () => HttpResponse.json({ price: 187.5 })),
];

export const server = setupServer(...handlers);
