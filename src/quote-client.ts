import type { QuoteClient } from './throttled-quote-service';

export class HttpQuoteClient implements QuoteClient {
  constructor(private baseUrl: string) {}

  async getQuote(symbol: string): Promise<number> {
    const response = await fetch(
      `${this.baseUrl}/quote?symbol=${encodeURIComponent(symbol)}`,
    );
    if (response.status === 429) throw new Error('API_RATE_LIMITED');
    if (!response.ok) throw new Error('API_UNAVAILABLE');
    const data = await response.json();
    if (typeof data.price !== 'number' || !Number.isFinite(data.price)) {
      throw new Error('INVALID_RESPONSE_FORMAT');
    }
    return data.price;
  }
}
