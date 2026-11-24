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

describe('calcLoyaltyDiscount: від 1 до 3 років', () => {
  it.each([
    { years: 0.99, expected: 0 },
    { years: 1, expected: 5 },
    { years: 2, expected: 5 },
    { years: 3, expected: 5 },
  ])('стаж $years → $expected %', ({ years, expected }) => {
    expect(calcLoyaltyDiscount(years)).toBe(expected);
  });
});

describe('calcLoyaltyDiscount: від 3 до 5 років', () => {
  it.each([
    { years: 3, expected: 5 },
    { years: 3.01, expected: 10 },
    { years: 4, expected: 10 },
    { years: 5, expected: 10 },
  ])('стаж $years → $expected %', ({ years, expected }) => {
    expect(calcLoyaltyDiscount(years)).toBe(expected);
  });
});

describe('calcLoyaltyDiscount: понад 5 років', () => {
  it.each([
    { years: 5, expected: 10 },
    { years: 5.01, expected: 15 },
    { years: 10, expected: 15 },
    { years: 40, expected: 15 },
  ])('стаж $years → $expected %', ({ years, expected }) => {
    expect(calcLoyaltyDiscount(years)).toBe(expected);
  });
});

describe('calcLoyaltyDiscount: день народження', () => {
  it.each([
    { years: 0.5, isBirthday: true, expected: 0 },
    { years: 1, isBirthday: true, expected: 10 },
    { years: 4, isBirthday: true, expected: 20 },
    { years: 6, isBirthday: true, expected: 30 },
    { years: 6, isBirthday: false, expected: 15 },
  ])(
    'стаж $years, день народження: $isBirthday → $expected %',
    ({ years, isBirthday, expected }) => {
      expect(calcLoyaltyDiscount(years, { isBirthday })).toBe(expected);
    },
  );

  it('без параметрів знижка не подвоюється', () => {
    expect(calcLoyaltyDiscount(2)).toBe(5);
  });
});
