import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ThrottledQuoteService } from '../src/throttled-quote-service';
import type {
  QuoteClient,
  AlertNotifier,
} from '../src/throttled-quote-service';
import { InMemoryAuditLog } from './fakes/in-memory-audit-log';

const START = new Date('2026-03-15T10:00:00.000Z');

describe('ThrottledQuoteService', () => {
  let client: QuoteClient;
  let notifier: AlertNotifier;
  let log: InMemoryAuditLog;
  let service: ThrottledQuoteService;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
    client = { getQuote: vi.fn().mockResolvedValue(187.5) }; // заглушка
    notifier = { notify: vi.fn().mockResolvedValue(undefined) }; // шпигун
    log = new InMemoryAuditLog(); // підробка
    service = new ThrottledQuoteService(client, log, notifier);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const callTimes = async (n: number) => {
    for (let i = 0; i < n; i++) await service.getQuote('AAPL');
  };

  describe('у межах ліміту', () => {
    it('повертає ціну, отриману від клієнта', async () => {
      await expect(service.getQuote('AAPL')).resolves.toBe(187.5);
      expect(client.getQuote).toHaveBeenCalledWith('AAPL');
    });

    it('пропускає перші три виклики в одну мить', async () => {
      await callTimes(3);
      expect(client.getQuote).toHaveBeenCalledTimes(3);
    });
  });

  describe('межа вікна 10 секунд', () => {
    it.each([
      { elapsedMs: 9_999, allowed: false },
      { elapsedMs: 10_000, allowed: true },
      { elapsedMs: 10_001, allowed: true },
    ])(
      'четвертий виклик через $elapsedMs мс: дозволено = $allowed',
      async ({ elapsedMs, allowed }) => {
        await callTimes(3);
        vi.advanceTimersByTime(elapsedMs);

        const result = service.getQuote('AAPL');

        if (allowed) {
          await expect(result).resolves.toBe(187.5);
        } else {
          await expect(result).rejects.toThrow('RATE_LIMIT_EXCEEDED');
        }
      },
    );

    it('вікно ковзне: звільняється слот саме найстаршого виклику', async () => {
      await service.getQuote('AAPL'); // t = 0
      vi.advanceTimersByTime(4_000);
      await service.getQuote('AAPL'); // t = 4000
      vi.advanceTimersByTime(4_000);
      await service.getQuote('AAPL'); // t = 8000

      vi.advanceTimersByTime(2_000); // t = 10000: виклик з t = 0 вийшов із вікна
      await expect(service.getQuote('AAPL')).resolves.toBe(187.5);

      vi.advanceTimersByTime(1); // t = 10001: у вікні 4000, 8000, 10000
      await expect(service.getQuote('AAPL')).rejects.toThrow(
        'RATE_LIMIT_EXCEEDED',
      );
    });

    it('відхилений виклик не продовжує блокування', async () => {
      await callTimes(3);
      vi.advanceTimersByTime(5_000);
      await expect(service.getQuote('AAPL')).rejects.toThrow(
        'RATE_LIMIT_EXCEEDED',
      );

      vi.advanceTimersByTime(5_000); // 10 с від перших трьох викликів
      await expect(service.getQuote('AAPL')).resolves.toBe(187.5);
    });

    it('паралельні виклики разом не перевищують ліміт', async () => {
      const results = await Promise.allSettled([
        service.getQuote('AAPL'),
        service.getQuote('AAPL'),
        service.getQuote('AAPL'),
        service.getQuote('AAPL'),
      ]);

      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
      expect(results.filter((r) => r.status === 'rejected')).toHaveLength(1);
      expect(client.getQuote).toHaveBeenCalledTimes(3);
    });

    it('використовує власні ліміт і вікно з параметрів', async () => {
      const strict = new ThrottledQuoteService(client, log, notifier, {
        limit: 1,
        windowMs: 1_000,
      });
      await strict.getQuote('AAPL');
      await expect(strict.getQuote('AAPL')).rejects.toThrow(
        'RATE_LIMIT_EXCEEDED',
      );
      vi.advanceTimersByTime(1_000);
      await expect(strict.getQuote('AAPL')).resolves.toBe(187.5);
    });
  });

  describe('журнал викликів (підробка, перевірка стану)', () => {
    it('записує статуси ok та limited з моментом виклику', async () => {
      await callTimes(3);
      await expect(service.getQuote('MSFT')).rejects.toThrow();

      expect(log.statuses).toEqual(['ok', 'ok', 'ok', 'limited']);
      expect(log.entries[3]).toEqual({
        symbol: 'MSFT',
        status: 'limited',
        at: START.getTime(),
      });
    });

    it('відхилений виклик не звертається до клієнта', async () => {
      await callTimes(3);
      await expect(service.getQuote('AAPL')).rejects.toThrow();
      expect(client.getQuote).toHaveBeenCalledTimes(3);
    });
  });

  describe('сценарії відмови залежностей', () => {
    it('помилка API передається далі, а виклик лишається в журналі як failed', async () => {
      client.getQuote = vi.fn().mockRejectedValue(new Error('API_UNAVAILABLE'));

      await expect(service.getQuote('AAPL')).rejects.toThrow('API_UNAVAILABLE');

      expect(log.statuses).toEqual(['failed']);
    });

    it('невдалі виклики API зараховуються в ліміт', async () => {
      client.getQuote = vi.fn().mockRejectedValue(new Error('API_UNAVAILABLE'));
      for (let i = 0; i < 3; i++) {
        await expect(service.getQuote('AAPL')).rejects.toThrow(
          'API_UNAVAILABLE',
        );
      }

      await expect(service.getQuote('AAPL')).rejects.toThrow(
        'RATE_LIMIT_EXCEEDED',
      );
      expect(client.getQuote).toHaveBeenCalledTimes(3);
    });

    it('збій сповіщення не змінює результат: повертається RATE_LIMIT_EXCEEDED', async () => {
      notifier.notify = vi.fn().mockRejectedValue(new Error('SMTP_DOWN'));
      await callTimes(3);

      await expect(service.getQuote('AAPL')).rejects.toThrow(
        'RATE_LIMIT_EXCEEDED',
      );
      expect(log.statuses).toEqual(['ok', 'ok', 'ok', 'limited']);
    });
  });

  describe('сповіщення (перевірка взаємодії)', () => {
    // Сповіщення не змінює стану системи, який можна було б прочитати
    // з підробки, тому перевірити його можна лише за фактом виклику.
    it('надсилає одне сповіщення про перевищення ліміту', async () => {
      await callTimes(3);
      await expect(service.getQuote('MSFT')).rejects.toThrow();

      expect(notifier.notify).toHaveBeenCalledTimes(1);
      expect(notifier.notify).toHaveBeenCalledWith(
        expect.stringContaining('MSFT'),
      );
    });

    it('не надсилає сповіщень, поки ліміт не перевищено', async () => {
      await callTimes(3);
      expect(notifier.notify).not.toHaveBeenCalled();
    });
  });

  describe('некоректний символ', () => {
    it.each(['', '   '])(
      'відхиляє символ %j і не звертається до залежностей',
      async (symbol) => {
        await expect(service.getQuote(symbol)).rejects.toThrow(
          'INVALID_SYMBOL',
        );
        expect(client.getQuote).not.toHaveBeenCalled();
        expect(log.entries).toHaveLength(0);
      },
    );
  });
});
