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
  if (years <= 3) return 5;
  if (years <= 5) return 10;
  return 15;
}
