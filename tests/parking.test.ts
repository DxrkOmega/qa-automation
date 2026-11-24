import { describe, it, expect } from 'vitest';
import { calcParkingFee } from '../src/parking';

describe('calcParkingFee: некоректна тривалість', () => {
  it.each([-1, -60, 10.5])('відхиляє тривалість %s', (minutes) => {
    expect(() => calcParkingFee(minutes)).toThrow('INVALID_DURATION');
  });
});

describe('calcParkingFee: безкоштовні 15 хвилин', () => {
  it.each([0, 1, 15])('перші 15 хвилин безкоштовні: %i', (minutes) => {
    expect(calcParkingFee(minutes)).toBe(0);
  });
});

describe('calcParkingFee: перша година', () => {
  it.each([
    { minutes: 15, expected: 0 },
    { minutes: 16, expected: 30 },
    { minutes: 60, expected: 30 },
  ])('тривалість $minutes → $expected', ({ minutes, expected }) => {
    expect(calcParkingFee(minutes)).toBe(expected);
  });
});

describe('calcParkingFee: наступні години', () => {
  // 61 хв: 30 + 1 × 20 = 50; 121 хв: 30 + 2 × 20 = 70
  it.each([
    { minutes: 61, expected: 50 },
    { minutes: 120, expected: 50 },
    { minutes: 121, expected: 70 },
    { minutes: 180, expected: 70 },
  ])('тривалість $minutes → $expected', ({ minutes, expected }) => {
    expect(calcParkingFee(minutes)).toBe(expected);
  });
});

describe('calcParkingFee: максимум за добу', () => {
  // 540 хв: 30 + 8 × 20 = 190; 600 хв: 30 + 9 × 20 = 210 → обмежено до 200
  it.each([
    { minutes: 540, expected: 190 },
    { minutes: 600, expected: 200 },
    { minutes: 1440, expected: 200 },
  ])(
    'обмеження добової плати: $minutes → $expected',
    ({ minutes, expected }) => {
      expect(calcParkingFee(minutes)).toBe(expected);
    },
  );
});

describe('calcParkingFee: нічний тариф', () => {
  // нічний тариф застосовується після обмеження добової плати: 200 / 2 = 100
  it.each([
    { minutes: 60, expected: 15 },
    { minutes: 121, expected: 35 },
    { minutes: 600, expected: 100 },
  ])('нічний тариф: $minutes → $expected', ({ minutes, expected }) => {
    expect(calcParkingFee(minutes, { night: true })).toBeCloseTo(expected, 2);
  });
});

describe('calcParkingFee: вихідний день', () => {
  // 200 × 0.8 = 160; 200 / 2 × 0.8 = 80
  it.each([
    { minutes: 600, opts: { weekend: true }, expected: 160 },
    { minutes: 600, opts: { night: true, weekend: true }, expected: 80 },
  ])('вихідний: $minutes $opts → $expected', ({ minutes, opts, expected }) => {
    expect(calcParkingFee(minutes, opts)).toBeCloseTo(expected, 2);
  });
});

describe('calcParkingFee: заокруглення', () => {
  // 45 хв, ніч, вихідний: 30 / 2 × 0.8 = 12; 121 хв: 70 / 2 × 0.8 = 28
  it.each([
    { minutes: 45, expected: 12 },
    { minutes: 121, expected: 28 },
  ])('результат $minutes хв дорівнює $expected', ({ minutes, expected }) => {
    expect(calcParkingFee(minutes, { night: true, weekend: true })).toBe(
      expected,
    );
  });
});
