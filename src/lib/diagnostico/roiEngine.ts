export interface ROIInput {
  monthlyOperationalHours: number;
  manualProcessPercentage: number; // e.g., 40 for 40%
  averageHourlySalary: number;     // e.g., 250 MXN/hr
  annualSoftwareSpend: number;     // e.g., 15000 MXN/yr
  solutionCost: number;            // e.g., 45000 MXN
  efficiencyGainPercentage?: number; // Optional, default is 35%
}

export interface ROIProjections {
  annualManualHours: number;
  annualManualCost: number;
  yearlySavingsConservative: number;
  yearlySavingsExpected: number;
  yearlySavingsOptimistic: number;
  paybackMonths: number;
  fiveYearNetBenefitConservative: number;
  fiveYearNetBenefitExpected: number;
  fiveYearNetBenefitOptimistic: number;
}

/**
 * Calculates financial ROI projections deterministically.
 */
export function calculateROI(input: ROIInput): ROIProjections {
  const {
    monthlyOperationalHours,
    manualProcessPercentage,
    averageHourlySalary,
    annualSoftwareSpend,
    solutionCost,
    efficiencyGainPercentage = 35
  } = input;

  // 1. Calculate base manual costs
  const annualManualHours = monthlyOperationalHours * 12 * (manualProcessPercentage / 100);
  const annualManualCost = annualManualHours * averageHourlySalary;

  // 2. Yearly savings by scenario
  // Conservative: 20% manual cost savings + 10% software optimization
  const yearlySavingsConservative = Math.round(annualManualCost * 0.20 + annualSoftwareSpend * 0.10);
  
  // Expected: efficiencyGainPercentage (default 35%) manual cost savings + 15% software optimization
  const expectedGainFactor = efficiencyGainPercentage / 100;
  const yearlySavingsExpected = Math.round(annualManualCost * expectedGainFactor + annualSoftwareSpend * 0.15);
  
  // Optimistic: 50% manual cost savings + 25% software optimization
  const yearlySavingsOptimistic = Math.round(annualManualCost * 0.50 + annualSoftwareSpend * 0.25);

  // 3. Payback Period in months (based on expected scenario)
  const paybackMonths = yearlySavingsExpected > 0 
    ? parseFloat(((solutionCost / yearlySavingsExpected) * 12).toFixed(1))
    : 999;

  // 4. 5-Year Net Benefit (Total savings - initial implementation cost)
  const fiveYearNetBenefitConservative = Math.round(yearlySavingsConservative * 5 - solutionCost);
  const fiveYearNetBenefitExpected = Math.round(yearlySavingsExpected * 5 - solutionCost);
  const fiveYearNetBenefitOptimistic = Math.round(yearlySavingsOptimistic * 5 - solutionCost);

  return {
    annualManualHours: Math.round(annualManualHours),
    annualManualCost: Math.round(annualManualCost),
    yearlySavingsConservative,
    yearlySavingsExpected,
    yearlySavingsOptimistic,
    paybackMonths,
    fiveYearNetBenefitConservative,
    fiveYearNetBenefitExpected,
    fiveYearNetBenefitOptimistic
  };
}
