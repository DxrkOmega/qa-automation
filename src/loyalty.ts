export interface LoyaltyOptions {
  isBirthday?: boolean;
}

// Межі стажу (у роках): до 1 року знижки немає, далі кожна межа
// включно належить нижчому рівню (3 років ще 5 %, 5 років ще 10 %).
const NO_DISCOUNT_BELOW = 1;
const FIRST_TIER_MAX = 3;
const SECOND_TIER_MAX = 5;

const FIRST_TIER_DISCOUNT = 5;
const SECOND_TIER_DISCOUNT = 10;
const THIRD_TIER_DISCOUNT = 15;

const BIRTHDAY_MULTIPLIER = 2;

function assertValidTenure(years: number): void {
  if (!Number.isFinite(years) || years < 0) {
    throw new Error('INVALID_TENURE');
  }
}

export function calcBaseDiscount(years: number): number {
  if (years < NO_DISCOUNT_BELOW) return 0;
  if (years <= FIRST_TIER_MAX) return FIRST_TIER_DISCOUNT;
  if (years <= SECOND_TIER_MAX) return SECOND_TIER_DISCOUNT;
  return THIRD_TIER_DISCOUNT;
}

export function calcLoyaltyDiscount(
  years: number,
  options: LoyaltyOptions = {},
): number {
  assertValidTenure(years);
  const base = calcBaseDiscount(years);
  return options.isBirthday ? base * BIRTHDAY_MULTIPLIER : base;
}
