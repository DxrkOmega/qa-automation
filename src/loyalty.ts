export interface LoyaltyOptions {
  isBirthday?: boolean;
}

export function calcLoyaltyDiscount(
  years: number,
  options: LoyaltyOptions = {},
): number {
  if (!Number.isFinite(years) || years < 0) {
    throw new Error('INVALID_TENURE');
  }
  if (years < 1) return 0;
  return 5;
}
