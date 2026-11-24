import { describe, it, expect } from 'vitest';
import { calcLoyaltyDiscount } from '../src/loyalty';

describe('calcLoyaltyDiscount: некоректний стаж', () => {
  it.each([-1, -0.5, NaN, Infinity])('відхиляє стаж %s', (years) => {
    expect(() => calcLoyaltyDiscount(years)).toThrow('INVALID_TENURE');
  });
});
