import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRuleBasedRoutinePreview,
  generateAssistantAdvice,
  generateDailyRoutineWithAI,
  parseAndValidateAssistantResponse,
  parseAndValidateRoutineResponse,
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

test('parseAndValidateAssistantResponse parses valid JSON, strips HTML, and rejects malformed/incomplete payloads', () => {
  const env = makeMockEnv(170);

  const validJson = JSON.stringify({
    environmentalContext: '<b>Kolkata</b> US AQI 170 (Unhealthy).',
    identifiedProblem: 'Elevated winter PM2.5.',
    recommendedActions: [
      {
        action: '<script>alert(1)</script>Run HEPA filtration indoors',
        whyItMatters: 'Reduces indoor fine particulate buildup.',
        expectedBenefit: 'Cleaner bedroom air',
        estimatedImpact: '40-60% indoor PM2.5 drop',
        lowResourceAlternative: 'Box fan with MERV-13 filter',
      },
    ],
    confidenceAndLimitations: 'Station grid estimate.',
    medicalDisclaimer: 'Not medical advice.',
    followUpSuggestions: ['Check ventilation timing', ''],
  });

  const parsed = parseAndValidateAssistantResponse(validJson, env);
  assert.equal(parsed.environmentalContext, 'Kolkata US AQI 170 (Unhealthy).');
  assert.equal(parsed.recommendedActions.length, 1);
  assert.equal(parsed.recommendedActions[0].action.includes('<script>'), false);
  assert.equal(parsed.followUpSuggestions.length, 1);

  assert.throws(() => parseAndValidateAssistantResponse('', env), /empty response/);
  assert.throws(() => parseAndValidateAssistantResponse('{bad json', env), /format validation failed/);
  assert.throws(
    () =>
      parseAndValidateAssistantResponse(
        JSON.stringify({ environmentalContext: 'ok', identifiedProblem: 'risk', recommendedActions: [] }),
        env
      ),
    /omitted required structured fields/
  );
});

test('parseAndValidateRoutineResponse validates blocks and rejects empty or malformed output', () => {
  const env = makeMockEnv(140);

  const validRoutine = JSON.stringify({
    summary: 'Moderate-to-poor winter haze day.',
    bestOutdoorWindow: '1:00 PM - 3:00 PM',
    avoidWindow: '7:00 AM - 9:30 AM',
    blocks: [
      {
        period: 'Morning',
        timeRange: '07:00 - 11:00',
        title: 'Protected School Commute',
        actions: ['Wear N95 outdoors', '<b>Seal</b> bedroom window'],
        exposureTip: 'Avoid busy junctions.',
        lowEmissionAlternative: 'Take metro rail.',
        ventilationGuidance: 'Keep windows closed.',
      },
    ],
    confidenceNote: 'Based on hourly forecast.',
  });

  const plan = parseAndValidateRoutineResponse(validRoutine, env);
  assert.equal(plan.source, 'gemini');
  assert.equal(plan.blocks.length, 1);
  assert.equal(plan.blocks[0].actions[1], 'Seal bedroom window');

  assert.throws(() => parseAndValidateRoutineResponse('', env), /empty response/);
  assert.throws(() => parseAndValidateRoutineResponse('not-json', env), /format validation failed/);
  assert.throws(
    () => parseAndValidateRoutineResponse(JSON.stringify({ summary: 'Missing blocks', blocks: [] }), env),
    /incomplete schedule blocks/
  );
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
