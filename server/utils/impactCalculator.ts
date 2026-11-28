import type { ImpactBreakdownItem, ImpactInputs, ImpactResult } from '../../src/types/airaware.ts';

/**
 * Transparent emission factors used for household carbon impact estimates:
 * - Passenger car (average petrol urban cycle): 0.192 kg CO2 / km (DEFRA / EPA blended)
 * - Urban public transit (metro / bus blended): 0.068 kg CO2 / passenger-km (net saving ~0.124 kg/km)
 * - Short cold-start urban car trip (~3.5 km average): 0.78 kg CO2 / trip
 * - Grid electricity blended factor: 0.58 kg CO2 / kWh (typical urban thermal-renewable mix)
 * - High-efficiency appliance / LED reduction: ~0.45 kWh saved per active hour
 * - HVAC/cooling thermostat 1°C moderation: ~1.1 kWh saved per day during peak season
 * - Shifting 1 red-meat/high-footprint meal to plant-forward meal: ~2.1 kg CO2e saved
 */
const CAR_KG_PER_KM = 0.192;
const TRANSIT_KG_PER_KM = 0.068;
const SHORT_TRIP_SAVING_KG = 0.78;
const GRID_KG_PER_KWH = 0.58;
const APPLIANCE_KWH_SAVED_PER_HOUR = 0.45;
const THERMOSTAT_KWH_PER_DEG_PER_DAY = 1.1;
const LOW_CARBON_MEAL_SAVING_KG = 2.1;

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function sanitizeImpactInputs(raw: Partial<ImpactInputs>): ImpactInputs {
  return {
    commuteKmPerDay: clamp(raw.commuteKmPerDay, 0, 150, 14),
    carDaysSwitchedToTransit: clamp(raw.carDaysSwitchedToTransit, 0, 7, 3),
    shortTripsEliminatedPerWeek: clamp(raw.shortTripsEliminatedPerWeek, 0, 20, 3),
    efficientApplianceHoursPerDay: clamp(raw.efficientApplianceHoursPerDay, 0, 16, 4),
    thermostatAdjustmentDegC: clamp(raw.thermostatAdjustmentDegC, 0, 5, 1.5),
    renewableOrLowCarbonMealsPerWeek: clamp(raw.renewableOrLowCarbonMealsPerWeek, 0, 21, 4),
  };
}

export function calculateEnvironmentalImpact(rawInputs: Partial<ImpactInputs>): ImpactResult {
  const inputs = sanitizeImpactInputs(rawInputs);
  const weeksPerYear = 52;
  const monthsPerYear = 12;

  // 1. Commute shift (car -> public transit)
  const commuteNetSavingPerKm = CAR_KG_PER_KM - TRANSIT_KG_PER_KM;
  const yearlyCommuteSaved =
    inputs.commuteKmPerDay * inputs.carDaysSwitchedToTransit * weeksPerYear * commuteNetSavingPerKm;

  // 2. Trip chaining / eliminating unnecessary short vehicle trips
  const yearlyShortTripsSaved =
    inputs.shortTripsEliminatedPerWeek * weeksPerYear * SHORT_TRIP_SAVING_KG;

  // 3. Energy-efficient appliance usage
  const yearlyApplianceSaved =
    inputs.efficientApplianceHoursPerDay *
    365 *
    APPLIANCE_KWH_SAVED_PER_HOUR *
    GRID_KG_PER_KWH;

  // 4. Heating/Cooling thermostat moderation
  const yearlyThermostatSaved =
    inputs.thermostatAdjustmentDegC *
    180 * // Active heating/cooling days per year
    THERMOSTAT_KWH_PER_DEG_PER_DAY *
    GRID_KG_PER_KWH;

  // 5. Low-carbon meal shifts
  const yearlyMealsSaved =
    inputs.renewableOrLowCarbonMealsPerWeek * weeksPerYear * LOW_CARBON_MEAL_SAVING_KG;

  const breakdown: ImpactBreakdownItem[] = [
    {
      category: 'Public Transit Commute Shift',
      monthlyKgCo2: round1(yearlyCommuteSaved / monthsPerYear),
      yearlyKgCo2: round1(yearlyCommuteSaved),
      assumption: `${inputs.commuteKmPerDay} km/day × ${inputs.carDaysSwitchedToTransit} days/wk saving 0.124 kg CO2/km vs private petrol car.`,
    },
    {
      category: 'Errand Chaining & Fewer Short Trips',
      monthlyKgCo2: round1(yearlyShortTripsSaved / monthsPerYear),
      yearlyKgCo2: round1(yearlyShortTripsSaved),
      assumption: `${inputs.shortTripsEliminatedPerWeek} short cold-start car trips (~3.5 km) avoided per week at 0.78 kg CO2/trip.`,
    },
    {
      category: 'Energy-Efficient Appliances & LEDs',
      monthlyKgCo2: round1(yearlyApplianceSaved / monthsPerYear),
      yearlyKgCo2: round1(yearlyApplianceSaved),
      assumption: `${inputs.efficientApplianceHoursPerDay} hrs/day saving 0.45 kWh/hr at 0.58 kg CO2/kWh grid intensity.`,
    },
    {
      category: 'Thermostat Moderation (180 Seasonal Days)',
      monthlyKgCo2: round1(yearlyThermostatSaved / monthsPerYear),
      yearlyKgCo2: round1(yearlyThermostatSaved),
      assumption: `${inputs.thermostatAdjustmentDegC}°C adjustment saving 1.1 kWh/°C/day across 180 active heating/cooling days.`,
    },
    {
      category: 'Plant-Forward Household Meals',
      monthlyKgCo2: round1(yearlyMealsSaved / monthsPerYear),
      yearlyKgCo2: round1(yearlyMealsSaved),
      assumption: `${inputs.renewableOrLowCarbonMealsPerWeek} meals/wk shifted saving ~2.1 kg CO2e per meal.`,
    },
  ];

  const yearlyCo2SavedKg = round1(
    yearlyCommuteSaved +
      yearlyShortTripsSaved +
      yearlyApplianceSaved +
      yearlyThermostatSaved +
      yearlyMealsSaved
  );
  const monthlyCo2SavedKg = round1(yearlyCo2SavedKg / monthsPerYear);

  // Baseline household footprint for comparison (urban car commute + baseline household power + diet)
  const baselineCommuteYearly =
    Math.max(inputs.commuteKmPerDay, 10) * 5 * weeksPerYear * CAR_KG_PER_KM +
    Math.max(inputs.shortTripsEliminatedPerWeek, 2) * weeksPerYear * SHORT_TRIP_SAVING_KG;
  const baselineHouseholdYearly = 2400; // Average urban residential electricity + dietary baseline
  const baselineYearlyCo2Kg = round1(baselineCommuteYearly + baselineHouseholdYearly);
  const newYearlyCo2Kg = round1(Math.max(0, baselineYearlyCo2Kg - yearlyCo2SavedKg));
  const percentReduction =
    baselineYearlyCo2Kg > 0
      ? round1(Math.min(95, (yearlyCo2SavedKg / baselineYearlyCo2Kg) * 100))
      : 0;

  // Mature urban tree absorbs roughly ~21 kg CO2/year
  const equivalentTreesPlanted = round1(yearlyCo2SavedKg / 21);

  return {
    monthlyCo2SavedKg,
    yearlyCo2SavedKg,
    baselineYearlyCo2Kg,
    newYearlyCo2Kg,
    percentReduction,
    equivalentTreesPlanted,
    breakdown,
    methodologyNotes: [
      'Transport factors compare average petrol passenger cars (0.192 kg CO2/km) with urban metro/bus transit (0.068 kg CO2/passenger-km).',
      'Electricity savings assume a blended urban grid factor of 0.58 kg CO2/kWh; local grids with higher renewable share will see smaller kWh CO2 deltas.',
      'Tree absorption equivalence uses a standard 21 kg CO2/year per mature urban tree benchmark for illustration only.',
    ],
    exposureVsEmissionsClarification:
      'Important distinction: Cutting CO2 emissions reduces long-term climate warming and regional fossil-fuel combustion, but does NOT immediately lower the PM2.5 smog concentration around your home today. To reduce personal PM2.5 exposure right now, rely on indoor HEPA/DIY filtration, timing outdoor trips for cleaner hours, and well-fitted N95/FFP2 respirators when AQI is Poor or worse.',
  };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}
