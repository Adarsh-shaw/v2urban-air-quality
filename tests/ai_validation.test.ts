import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRuleBasedRoutinePreview,
  generateAssistantAdvice,
  generateDailyRoutineWithAI,
} from '../server/services/geminiService.ts';
import { classifyAqi, PRESET_LOCATIONS } from '../server/services/environmentalService.ts';
import { buildDefaultProfile } from '../server/services/storeService.ts';
import type { EnvironmentalData } from '../src/types/airaware.ts';

function makeMockEnv(aqi: number): EnvironmentalData {
  return {
    location: PRESET_LOCATIONS[0],
    aqi,
    severity: classifyAqi(aqi),
    pollutants: {
      pm25: aqi * 0.5,
      pm10: aqi * 0.85,
      no2: 32,
      so2: 10,
      o3: 40,
      co: 600,
    },
    weather: {
      temperatureC: 16,
      humidityPct: 72,
      windKmh: 6,
      conditionLabel: 'Haze',
    },
    hourlyTrend: [
      { time: '2026-11-28T08:00', label: '8AM', aqi: aqi + 15, pm25: 80, pm10: 140, temperature: 15, humidity: 78 },
      { time: '2026-11-28T14:00', label: '2PM', aqi: Math.max(25, aqi - 25), pm25: 55, pm10: 98, temperature: 22, humidity: 58 },
      { time: '2026-11-28T21:00', label: '9PM', aqi: aqi + 25, pm25: 90, pm10: 155, temperature: 16, humidity: 80 },
    ],
    dailyTrend: [],
    source: 'live',
    provider: 'Test Telemetry',
    fetchedAt: new Date().toISOString(),
    isStale: false,
  };
}

test('buildRuleBasedRoutinePreview replaces outdoor exercise with indoor routines when AQI >= 151', () => {
  const profile = buildDefaultProfile('hh_routine_test_01');
  const unhealthyEnv = makeMockEnv(185);
  const plan = buildRuleBasedRoutinePreview(unhealthyEnv, profile);

  assert.equal(plan.blocks.length, 3);
  assert.equal(plan.blocks[0].period, 'Morning');
  assert.equal(plan.blocks[1].period, 'Afternoon');
  assert.equal(plan.blocks[2].period, 'Evening');
  assert.equal(plan.source, 'rule-based-fallback');

  const combinedText = plan.blocks.flatMap((b) => b.actions).join(' ').toLowerCase();
  assert.ok(combinedText.includes('indoor'), 'Should prioritize indoor movement at Unhealthy AQI');
  assert.ok(plan.bestOutdoorWindow.includes('2PM'), 'Should identify lowest AQI window');
  assert.ok(plan.avoidWindow.includes('9PM'), 'Should identify peak AQI window');
});

test('buildRuleBasedRoutinePreview allows outdoor schedule when AQI <= 50', () => {
  const profile = buildDefaultProfile('hh_routine_test_02');
  const goodEnv = makeMockEnv(34);
  const plan = buildRuleBasedRoutinePreview(goodEnv, profile);

  assert.ok(plan.summary.toLowerCase().includes('normal outdoor schedules'));
});

test('generateAssistantAdvice & generateDailyRoutineWithAI fail honestly when GEMINI_API_KEY is unset', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  const env = makeMockEnv(162);
  const profile = buildDefaultProfile('hh_ai_key_test_01');

  try {
    await assert.rejects(
      () => generateAssistantAdvice('Is it safe outside?', env, profile),
      /GEMINI_API_KEY is not configured/
    );
    await assert.rejects(
      () => generateDailyRoutineWithAI(env, profile),
      /GEMINI_API_KEY is not configured/
    );
  } finally {
    if (prevKey !== undefined) {
      process.env.GEMINI_API_KEY = prevKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
  }
});
