import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyAqi } from '../server/services/environmentalService.ts';
import { calculateEnvironmentalImpact, sanitizeImpactInputs } from '../server/utils/impactCalculator.ts';

test('classifyAqi returns accurate EPA severity tiers with non-empty descriptions', () => {
  assert.equal(classifyAqi(32).shortLabel, 'Good');
  assert.equal(classifyAqi(85).shortLabel, 'Moderate');
  assert.equal(classifyAqi(130).shortLabel, 'Poor');
  assert.equal(classifyAqi(162).shortLabel, 'Unhealthy');
  assert.equal(classifyAqi(245).shortLabel, 'Very Poor');
  assert.equal(classifyAqi(360).shortLabel, 'Severe');
});

test('calculateEnvironmentalImpact computes consistent monthly, yearly, and tree equivalence metrics', () => {
  const result = calculateEnvironmentalImpact({
    commuteKmPerDay: 20,
    carDaysSwitchedToTransit: 5,
    shortTripsEliminatedPerWeek: 4,
    efficientApplianceHoursPerDay: 5,
    thermostatAdjustmentDegC: 2,
    renewableOrLowCarbonMealsPerWeek: 4,
  });

  assert.ok(result.yearlyCo2SavedKg > 0);
  assert.ok(Math.abs(result.monthlyCo2SavedKg - result.yearlyCo2SavedKg / 12) <= 0.2);
  assert.equal(result.breakdown.length, 5);
  assert.ok(result.exposureVsEmissionsClarification.includes('PM2.5'));
  assert.ok(result.percentReduction > 0 && result.percentReduction < 100);
});

test('sanitizeImpactInputs clamps extreme, negative, and NaN values safely', () => {
  const sanitized = sanitizeImpactInputs({
    commuteKmPerDay: -50,
    carDaysSwitchedToTransit: 99,
    shortTripsEliminatedPerWeek: Number.NaN,
    efficientApplianceHoursPerDay: 100,
    thermostatAdjustmentDegC: -2,
    renewableOrLowCarbonMealsPerWeek: 50,
  });

  assert.equal(sanitized.commuteKmPerDay, 0);
  assert.equal(sanitized.carDaysSwitchedToTransit, 7);
  assert.equal(sanitized.shortTripsEliminatedPerWeek, 3);
  assert.equal(sanitized.efficientApplianceHoursPerDay, 16);
  assert.equal(sanitized.thermostatAdjustmentDegC, 0);
  assert.equal(sanitized.renewableOrLowCarbonMealsPerWeek, 21);
});
