export interface QuoteClient {
  getQuote(symbol: string): Promise<number>;
}

export type AuditStatus = 'ok' | 'failed' | 'limited';

export interface AuditEntry {
  symbol: string;
  status: AuditStatus;
  at: number;
}

export interface AuditLog {
  add(entry: AuditEntry): Promise<void>;
}

export interface AlertNotifier {
  notify(message: string): Promise<void>;
}

export interface ThrottleOptions {
  limit?: number;
  windowMs?: number;
}

export const DEFAULT_LIMIT = 3;
export const DEFAULT_WINDOW_MS = 10_000;

/**
 * Обмежувач частоти викликів зовнішнього API: не більше `limit` викликів
 * за ковзне вікно `windowMs`. Виклик, зроблений рівно через `windowMs`
 * після найстарішого, вікно вже не враховує. Відхилений виклик у ліміт
 * не зараховується; виклик, що завершився помилкою API, зараховується,
 * бо квоту зовнішнього сервісу вже витрачено.
 */
export class ThrottledQuoteService {
  private readonly limit: number;
  private readonly windowMs: number;
  private calls: number[] = [];

  constructor(
    private client: QuoteClient,
    private log: AuditLog,
    private notifier: AlertNotifier,
    options: ThrottleOptions = {},
  ) {
    this.limit = options.limit ?? DEFAULT_LIMIT;
    this.windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  }

  async getQuote(symbol: string): Promise<number> {
    if (symbol.trim() === '') throw new Error('INVALID_SYMBOL');

    const now = Date.now();
    this.calls = this.calls.filter((at) => now - at < this.windowMs);

    if (this.calls.length >= this.limit) {
      await this.log.add({ symbol, status: 'limited', at: now });
      await this.alert(`Перевищено ліміт ${this.limit} викликів: ${symbol}`);
      throw new Error('RATE_LIMIT_EXCEEDED');
    }

    // зараховуємо виклик синхронно, до першого await, щоб паралельні
    // виклики не могли разом перевищити ліміт
    this.calls.push(now);
    try {
      const price = await this.client.getQuote(symbol);
      await this.log.add({ symbol, status: 'ok', at: now });
      return price;
    } catch (error) {
      await this.log.add({ symbol, status: 'failed', at: now });
      throw error;
    }
  }

  private async alert(message: string): Promise<void> {
    try {
      await this.notifier.notify(message);
    } catch {
      // збій сповіщення не повинен змінювати результат виклику
    }
  }
}
