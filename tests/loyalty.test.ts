import { describe, it, expect } from 'vitest';
import { calcLoyaltyDiscount } from '../src/loyalty';

describe('calcLoyaltyDiscount: некоректний стаж', () => {
  it.each([-1, -0.5, NaN, Infinity])('відхиляє стаж %s', (years) => {
    expect(() => calcLoyaltyDiscount(years)).toThrow('INVALID_TENURE');
  });
});

describe('calcLoyaltyDiscount: стаж до року', () => {
  it.each([0, 0.5, 0.99])('стаж %s року дає знижку 0 %', (years) => {
    expect(calcLoyaltyDiscount(years)).toBe(0);
  });
});
