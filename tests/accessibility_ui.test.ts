import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();

function readAllSrcFiles(dir: string): Array<{ file: string; content: string }> {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: Array<{ file: string; content: string }> = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...readAllSrcFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push({ file: full, content: fs.readFileSync(full, 'utf8') });
    }
  }
  return results;
}

test('index.html and src/index.css enforce accessibility, metadata, dark theme, and reduced motion', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('<html lang="en">'));
  assert.ok(html.includes('AirAware AI'));
  assert.ok(html.includes('og:title'));

  const css = fs.readFileSync(path.join(ROOT, 'src/index.css'), 'utf8');
  assert.ok(css.includes('@custom-variant dark'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes('tabular-nums'));
});

test('Frontend source adheres to security, iframe, TypeScript cleanliness, and WCAG accessibility invariants', () => {
  const srcFiles = readAllSrcFiles(path.join(ROOT, 'src'));
  assert.ok(srcFiles.length > 0);

  for (const { file, content } of srcFiles) {
    assert.equal(content.includes('window.alert'), false, `${file} must not use window.alert`);
    assert.equal(content.includes('window.open'), false, `${file} must not use window.open`);
    assert.equal(
      content.includes('dangerouslySetInnerHTML'),
      false,
      `${file} must not use dangerouslySetInnerHTML`
    );
    assert.equal(
      content.includes('GEMINI_API_KEY'),
      false,
      `${file} must never reference GEMINI_API_KEY in client code`
    );
    assert.equal(
      content.includes('@google/genai'),
      false,
      `${file} must never import @google/genai on client`
    );
    assert.equal(
      content.includes('@ts-ignore') || content.includes('@ts-nocheck'),
      false,
      `${file} must not suppress TypeScript compiler checks`
    );
  }

  const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
  assert.ok(appTsx.includes('Skip to main content'));
  assert.ok(appTsx.includes('<main id="main-content"'));
  assert.ok(appTsx.includes('ErrorBoundary'));
  assert.ok(appTsx.includes('React.lazy') || appTsx.includes('lazy(() =>'));

  const trendTsx = fs.readFileSync(path.join(ROOT, 'src/components/AqiTrendCard.tsx'), 'utf8');
  assert.ok(trendTsx.includes('showChartTable'), 'Chart must provide accessible data table toggle');
  assert.ok(trendTsx.includes('aria-pressed'), 'Trend toggles must expose aria-pressed state');
  assert.ok(trendTsx.includes('aria-live="polite"'), 'Trend range updates must announce politely');

  const gaugeTsx = fs.readFileSync(path.join(ROOT, 'src/components/AqiGaugeCard.tsx'), 'utf8');
  assert.ok(gaugeTsx.includes('env.severity.shortLabel'), 'AQI severity must display explicit text label');
});

test('Interactive sliders expose aria-valuetext and layout uses responsive breakpoints cleanly', () => {
  const impactTsx = fs.readFileSync(path.join(ROOT, 'src/components/ImpactCalculatorView.tsx'), 'utf8');
  assert.ok(impactTsx.includes('aria-valuetext'), 'Impact sliders must expose aria-valuetext');

  const mobilityTsx = fs.readFileSync(path.join(ROOT, 'src/components/MobilityAdvisorView.tsx'), 'utf8');
  assert.ok(mobilityTsx.includes('aria-valuetext'), 'Mobility sliders must expose aria-valuetext');

  const profileTsx = fs.readFileSync(path.join(ROOT, 'src/components/ProfileSettingsView.tsx'), 'utf8');
  assert.ok(profileTsx.includes('aria-valuetext'), 'Profile threshold slider must expose aria-valuetext');

  const dashboardTsx = fs.readFileSync(path.join(ROOT, 'src/components/DashboardView.tsx'), 'utf8');
  assert.ok(dashboardTsx.includes('sm:') && dashboardTsx.includes('md:') && dashboardTsx.includes('lg:') && dashboardTsx.includes('xl:'));

  const sidebarTsx = fs.readFileSync(path.join(ROOT, 'src/components/Sidebar.tsx'), 'utf8');
  assert.ok(sidebarTsx.includes('role="dialog"') && sidebarTsx.includes('aria-modal="true"'));
  assert.ok(sidebarTsx.includes('overview'), 'Sidebar must include Overview landing page navigation');
});
