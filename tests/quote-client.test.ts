import { describe, it, expect } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server, QUOTE_URL } from './msw/server';
import { HttpQuoteClient } from '../src/quote-client';

const client = new HttpQuoteClient('https://api.example.com');

describe('HttpQuoteClient (MSW)', () => {
  it('повертає ціну з успішної відповіді', async () => {
    await expect(client.getQuote('AAPL')).resolves.toBe(187.5);
  });

  it('відхиляє відповідь зі статусом 503 помилкою API_UNAVAILABLE', async () => {
    server.use(
      http.get(QUOTE_URL, () => new HttpResponse(null, { status: 503 })),
    );
    await expect(client.getQuote('AAPL')).rejects.toThrow('API_UNAVAILABLE');
  });

  it('відрізняє відповідь 429 від інших помилкових статусів', async () => {
    server.use(
      http.get(QUOTE_URL, () => new HttpResponse(null, { status: 429 })),
    );
    await expect(client.getQuote('AAPL')).rejects.toThrow('API_RATE_LIMITED');
  });

  it.each([
    { name: 'ціна рядком', body: { price: '187.5' } },
    { name: 'ціна null', body: { price: null } },
    { name: 'поле price відсутнє', body: {} },
  ])('відхиляє некоректний формат: $name', async ({ body }) => {
    server.use(http.get(QUOTE_URL, () => HttpResponse.json(body)));
    await expect(client.getQuote('AAPL')).rejects.toThrow(
      'INVALID_RESPONSE_FORMAT',
    );
  });

  it('кодує символ у параметрі запиту', async () => {
    let captured: URL | undefined;
    server.use(
      http.get(QUOTE_URL, ({ request }) => {
        captured = new URL(request.url);
        return HttpResponse.json({ price: 1 });
      }),
    );

    await client.getQuote('BRK B');

    expect(captured?.searchParams.get('symbol')).toBe('BRK B');
  });

  it('опрацьовує мережеву помилку', async () => {
    server.use(http.get(QUOTE_URL, () => HttpResponse.error()));
    await expect(client.getQuote('AAPL')).rejects.toThrow();
  });

  it('запит до неописаної адреси не потрапляє в реальну мережу', async () => {
    const stray = new HttpQuoteClient('https://unknown.example.org');
    await expect(stray.getQuote('AAPL')).rejects.toThrow();
  });
});
