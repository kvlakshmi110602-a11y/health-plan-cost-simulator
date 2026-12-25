export interface Usage { primaryVisits: number; specialistVisits: number; otherCareCents: number; }
export interface PlanResult {
  planId: string; planName: string; copaysCents: number; deductiblePaidCents: number;
  coinsuranceCents: number; outOfPocketCents: number; capSavedCents: number;
  hitOutOfPocketMax: boolean; annualPremiumCents: number; employerContributionCents: number;
  totalCostCents: number; worstCaseCents: number; planPaysCents: number;
  isBest: boolean; extraVsBestCents: number;
}
export interface SensitivityBand { fromOtherCareCents: number; toOtherCareCents: number; bestPlanId: string; }
