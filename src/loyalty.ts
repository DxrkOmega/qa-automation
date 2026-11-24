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
  return 0;
}
