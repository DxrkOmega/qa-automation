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
