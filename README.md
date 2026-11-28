# AirAware AI — Your Intelligent Clean Air Companion

AirAware AI is a full-stack, GenAI-powered environmental health and sustainability web application built to help families and urban communities navigate severe winter smog and poor air quality. Going beyond raw Air Quality Index (AQI) numbers, it combines live environmental telemetry, household personalization, and structured Google Gemini reasoning to deliver practical daily routines, indoor air mitigation, sustainable mobility advice, and measurable carbon impact tracking.

---

## Table of Contents

1. [Problem Statement & Outcome](#problem-statement--outcome)
2. [Core Features](#core-features)
3. [System Architecture](#system-architecture)
4. [Tech Stack](#tech-stack)
5. [Project Structure](#project-structure)
6. [REST API Reference](#rest-api-reference)
7. [GenAI Architecture & Responsible AI](#genai-architecture--responsible-ai)
8. [Security, Privacy & Accessibility](#security-privacy--accessibility)
9. [Installation & Deployment](#installation--deployment)
10. [Testing & Verification](#testing--verification)
11. [Demonstration Flow](#demonstration-flow)

---

## Problem Statement & Outcome

Families living in smog-prone cities often see an AQI score without clear, trustworthy guidance on what to change in their morning commute, school routine, home ventilation, or budget filtration setup.

AirAware AI addresses this gap by:
- Translating local AQI, PM2.5, PM10, trace gases, and weather into immediate, actionable family decisions.
- Adapting guidance to household lifestyle, school/work departure times, transport options, and budget constraints.
- Distinguishing proven indoor air interventions (HEPA, DIY Corsi-Rosenthal filters, kitchen exhaust) from common myths (houseplants as primary air purifiers).
- Separating **immediate personal PM2.5 exposure protection** from **long-term CO₂ emission reductions** so users never confuse climate metrics with today's respiratory safety.

---

## Core Features

### 1. Overview & Intelligent Air Quality Dashboard (`LandingView.tsx` · `DashboardView.tsx`)
- **Mission Overview (`Overview` tab)**: Frames the urban winter smog challenge, links to all four evidence-based pillars, and highlights transparent data provenance and privacy commitments.
- **Live Environmental Telemetry (`AqiGaugeCard.tsx`, `PollutantMetricsGrid.tsx`)**: US EPA AQI, PM2.5, PM10, NO₂, O₃, SO₂, CO, temperature, humidity, wind speed, and weather condition label.
- **Accessible Severity Scale**: 6-band US EPA scale (`Good`, `Moderate`, `Poor`, `Unhealthy`, `Very Poor`, `Severe`) pairing color, explicit text labels, icons, and a live position marker.
- **Interactive Trend Visualization (`AqiTrendCard.tsx`)**: 24-hour and 5-day Recharts `AreaChart` with `aria-pressed` range toggles and a one-click **Data Table** toggle for screen readers and exact tabular inspection.
- **Data Provenance Transparency**: Explicitly labels readings as `Live Station Grid`, `Cached (10m)`, or `Estimated Baseline` (offline fallback)—never presenting estimates as live measurements.

### 2. GenAI Personal Assistant (`AIAssistantPanel.tsx`)
- Available both as a collapsible right-hand side rail on the Home dashboard and as a dedicated full-page workspace.
- Grounded in the selected city's live telemetry and the household's saved profile.
- Returns **validated structured JSON** containing:
  - Environmental context & identified primary risk
  - 2–4 concrete recommended actions, each with *Why it matters*, *Expected benefit*, *Estimated impact*, and a *Low-cost / limited-resource alternative*
  - Confidence & sensor limitations
  - Non-diagnostic health disclaimer and clickable follow-up prompts

### 3. Personalized Daily Routine Planner (`DailyPlannerView.tsx`)
- Generates **Morning**, **Afternoon**, and **Evening** plans aligned to hourly pollution trajectories, work/school departure & return times, transport mode, and home equipment.
- Automatically identifies the **Best Outdoor Window** and **Peak Smog Window to Minimize**.
- Provides an instant deterministic rule-based preview on load, plus on-demand personalized generation via Gemini 4 Hydrogen.

### 4. Indoor Air Quality Optimizer (`IndoorOptimizerView.tsx`)
- **Dynamic Ventilation Advisor**: Recommends open cross-ventilation, timed midday flushing, or sealed recirculation based on live local AQI.
- **Evidence-Graded Mitigation Cards**: Filterable across *High-Evidence Methods*, *Low-Budget Solutions*, and *Myths vs. Evidence*.
- Covers True HEPA purifiers, DIY Box Fan + MERV-13 (Corsi-Rosenthal) cubes, vented kitchen exhaust hoods, wet microfiber mopping, draft sealing, and why houseplants cannot replace mechanical PM2.5 filtration.

### 5. Sustainable Mobility Advisor (`MobilityAdvisorView.tsx`)
- Interactive distance, frequency, and round-trip controls comparing Metro/Electric Bus, 3-Person Carpool/EV, Electric Two-Wheelers, Walking/Cycling, and Consolidated Errand Chaining.
- Factors in live AQI safety: automatically flags vigorous outdoor cycling/walking when AQI reaches `Unhealthy` (`>= 151`) and prioritizes enclosed transit.

### 6. Environmental Impact Calculator (`ImpactCalculatorView.tsx`)
- Interactive sliders for daily commute distance, transit swaps, errand chaining, efficient appliance usage, thermostat moderation, and plant-forward meals.
- Displays monthly and yearly CO₂ savings, baseline comparison `BarChart`, tree-absorption benchmark, transparent emission factor methodology, and a clear PM2.5 vs. CO₂ distinction banner.

### 7. Community Intelligence Hub (`CommunityHubView.tsx`)
- Enables residents to log neighborhood observations (*Waste/Biomass Burning*, *Traffic Hotspot*, *Construction Dust*, *Clean-Air Initiative*), confirm existing reports, filter by city/category, and join local clean-air pledges.
- Automated moderation filters out external links, emails, and phone numbers to protect privacy and prevent spam.

### 8. Household Profile & Privacy Controls (`ProfileSettingsView.tsx`)
- Collects only essential lifestyle, transport, schedule, home resource, and optional comfort preferences—no personal emails, phone numbers, or medical records.
- Supports full edit and one-click deletion (`DELETE /api/profile`) from server storage.

---

## System Architecture

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the full Mermaid system diagram, trust boundaries, and data-flow specification.

```text
+------------------------------------------------------------------------+
|                     Frontend (React 19 + TypeScript + Vite)            |
|  TopBar (City Geocoding, Theme, Alerts)  |  Sidebar (8 Sections)       |
|  Dashboard | AI Assistant | Daily Planner | Indoor | Mobility          |
|  Impact Calculator | Community Hub | Profile & Settings                |
+-----------------------------------+------------------------------------+
                                    | HTTPS / REST (/api/*)
                                    v
+------------------------------------------------------------------------+
|                Backend Server (Express.js + TypeScript — server.ts)    |
|  Security Layer (server/security.ts):                                  |
|   - Origin-checked CORS | Security Headers | Sliding-Window Rate Limit |
|   - HTML/Script Sanitization | Prompt-Injection Guard | PII Moderation |
+---------------+------------------------+-------------------------------+
                |                        |
                v                        v
+-------------------------------+  +-------------------------------------+
| Environmental Telemetry       |  | GenAI Service                       |
| (environmentalService.ts)     |  | (geminiService.ts)                  |
| - Open-Meteo Air Quality API  |  | - @google/genai (gemini-4-hydrogen) |
| - Open-Meteo Forecast API     |  | - Strict responseSchema JSON output |
| - Open-Meteo Geocoding API    |  | - Context-grounded system policy    |
| - 10-minute coordinate cache  |  | - Rule-based routine preview helper |
+-------------------------------+  +-------------------------------------+
                |
                v
+------------------------------------------------------------------------+
| Persistence & Calculation Services                                     |
| - storeService.ts: Atomic JSON persistence (data/airaware-store.json)  |
| - impactCalculator.ts: Deterministic CO2 emission factor engine        |
+------------------------------------------------------------------------+
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Recharts, Lucide React |
| **Backend** | Node.js, Express 4, `tsx`, `dotenv` |
| **GenAI** | `@google/genai` SDK (`gemini-4-hydrogen` with structured JSON `responseSchema`) |
| **Environmental Data** | Open-Meteo Air Quality, Weather Forecast, and Geocoding REST APIs |
| **Persistence** | Atomic server-side JSON store (`data/airaware-store.json`) |
| **Testing** | Node.js built-in test runner (`node:test` via `tsx --test`) |

---

## Project Structure

```text
.
├── ARCHITECTURE.md                    # Mermaid system architecture & trust-boundary specification
├── server.ts                          # Express app factory, router mounting, error handlers, Vite/static serving
├── server/
│   ├── security.ts                    # Sanitization, prompt-injection defense, PII moderation, CORS, rate limiter, JSON/global error handlers
│   ├── routes/
│   │   ├── aiRoutes.ts                # POST /api/ai/assistant, /api/ai/routine, /api/ai/routine/preview
│   │   ├── communityRoutes.ts         # GET /api/community, POST reports, verify, challenge join
│   │   ├── environmentRoutes.ts       # GET /api/locations/search, /api/environment
│   │   ├── impactRoutes.ts            # POST /api/impact/calculate
│   │   └── profileRoutes.ts           # GET/PUT/DELETE /api/profile
│   ├── services/
│   │   ├── environmentalService.ts    # Open-Meteo live AQI/weather/geocoding, 10m TTL cache, fallback baseline
│   │   ├── geminiService.ts           # Server-side Gemini 4 Hydrogen assistant, routine planner & JSON schema validators
│   │   └── storeService.ts            # Atomic JSON file store for profiles, community reports, challenges
│   └── utils/
│       └── impactCalculator.ts        # Pure CO2 emission calculation engine & input clamping
├── src/
│   ├── App.tsx                        # Root application state, ErrorBoundary, lazy routes, dark-mode persistence
│   ├── index.css                      # Tailwind v4 @custom-variant dark, typography, reduced-motion rules
│   ├── main.tsx                       # React root mount
│   ├── types/
│   │   └── airaware.ts                # Shared TypeScript interfaces for client and server
│   ├── services/
│   │   └── api.ts                     # Typed frontend REST client
│   ├── utils/
│   │   └── aqiUi.ts                   # Accessible AQI color/icon/marker helpers
│   └── components/
│       ├── AIAssistantPanel.tsx       # Docked & full-screen GenAI conversational assistant
│       ├── AqiGaugeCard.tsx           # US EPA AQI circular gauge, severity icon & 6-band scale bar
│       ├── AqiTrendCard.tsx           # 24h / 5-day Recharts AreaChart with accessible Data Table toggle
│       ├── CityAirArt.tsx             # Inline SVG skyline and park illustrations
│       ├── CommunityHubView.tsx       # Local pollution reporting, confirmations, and pledges
│       ├── DailyPlannerView.tsx       # Personalized Morning/Afternoon/Evening planner
│       ├── DashboardView.tsx          # Composed telemetry dashboard, plan preview, and quick actions
│       ├── ErrorBoundary.tsx          # Accessible React error recovery boundary
│       ├── ImpactCalculatorView.tsx   # Interactive CO2 impact sliders, chart, and methodology
│       ├── IndoorOptimizerView.tsx    # Ventilation advisor, HEPA/DIY guides, myth-busting
│       ├── LandingView.tsx            # Mission overview, problem framing, and pillar navigation
│       ├── MobilityAdvisorView.tsx    # Exposure-aware commute mode comparison
│       ├── PollutantMetricsGrid.tsx   # PM2.5, PM10, Temperature, Humidity cards with sparklines
│       ├── ProfileSettingsView.tsx    # Household onboarding, preference editor, and data deletion
│       ├── Sidebar.tsx                # Responsive desktop/mobile navigation drawer
│       └── TopBar.tsx                 # City search, browser geolocation, alerts, theme toggle
├── tests/
│   ├── accessibility_ui.test.ts       # WCAG 2.2 AA, ErrorBoundary, responsive grids, dark-mode CSS & security checks
│   ├── ai_validation.test.ts          # Gemini JSON schema validation, routine safety rules & missing-key error handling
│   ├── api.test.ts                    # Express integration, malformed JSON, 404/400 errors, rate limits, fallback & CORS tests
│   ├── impact.test.ts                 # AQI classification & impact calculator unit tests
│   └── security.test.ts               # Sanitization, prompt-injection, and moderation tests
├── .env.example                       # Environment variable template
├── index.html                         # HTML entry, OpenGraph tags, Google Fonts
├── metadata.json                      # Application metadata & server-side Gemini capability flag
├── package.json                       # Scripts and dependencies
└── vite.config.ts                     # Vite build and Tailwind plugin configuration
```

---

## REST API Reference

| Method & Endpoint | Rate Limit | Description |
| :--- | :--- | :--- |
| `GET /api/health` | Unlimited | Health probe returning `{ status: "ok", timestamp }`. |
| `GET /api/locations/search?q=` | 90 / min | Searches preset cities and Open-Meteo Geocoding API. |
| `GET /api/environment?lat=&lon=&name=` | 90 / min | Returns live, cached, or fallback AQI, pollutants, weather, and hourly/daily trends. |
| `GET /api/profile` | 90 / min | Reads household preferences using `X-Profile-Id` header. |
| `PUT /api/profile` | 25 / min | Creates or updates sanitized household preferences. |
| `DELETE /api/profile` | 25 / min | Deletes saved household preferences from the server store. |
| `POST /api/ai/assistant` | 15 / min | Validates query, injects verified telemetry/profile, and returns structured Gemini JSON advice. |
| `POST /api/ai/routine/preview` | 90 / min | Returns an instant deterministic Morning/Afternoon/Evening routine preview. |
| `POST /api/ai/routine` | 15 / min | Generates a personalized 3-block daily schedule via Gemini 4 Hydrogen. |
| `POST /api/impact/calculate` | 90 / min | Computes monthly/yearly CO₂ savings and methodology breakdown. |
| `GET /api/community?city=` | 90 / min | Returns moderated community observations, breakdown counts, and challenges. |
| `POST /api/community/reports` | 25 / min | Publishes a new community observation after length, link, and PII checks. |
| `POST /api/community/reports/:id/verify` | 25 / min | Increments neighbor confirmation count for a report. |
| `POST /api/community/challenges/:id/join` | 25 / min | Increments participant count for a clean-air challenge. |

---

## GenAI Architecture & Responsible AI

- **Server-Only Key Handling**: `@google/genai` is imported and executed exclusively in `server/services/geminiService.ts`. No API keys are bundled into the frontend.
- **Structured Output Verification**: Calls `ai.models.generateContent` on `gemini-4-hydrogen` with `responseMimeType: "application/json"` and an explicit `responseSchema`. Returned JSON is parsed, verified for required fields, and length-sanitized before reaching the client.
- **Safety & Medical Guardrails**:
  - Grounded strictly in verified server-fetched telemetry (live, cached, or explicitly labeled fallback).
  - Never diagnoses medical conditions, prescribes treatment, or guarantees health protection.
  - Never recommends vigorous outdoor exercise when US AQI reaches `151+`.
  - Isolates untrusted user input inside `<user_query>` tags and rejects instruction-override attempts before calling the model.

---

## Security, Privacy & Accessibility

### Security & Privacy
- **Rate Limiting**: Sliding-window per-IP rate limiters (`90/min` reads, `25/min` writes, `15/min` AI generation) returning `X-RateLimit-*` headers and `429 Retry-After` responses.
- **CORS Allowlist**: Permits same-origin, `localhost`/`127.0.0.1`, `*.run.app`, `APP_URL`, and `ALLOWED_ORIGINS`; rejects untrusted origins on `/api/*` with `403`.
- **Input Sanitization & Moderation**: Strips HTML tags, control characters, and `javascript:`/`data:` URIs; blocks phone numbers, email addresses, and external URLs in community posts.
- **Minimal Data Collection**: Household preferences use an opaque client-generated `X-Profile-Id` (`hh_...`) without storing names, emails, or PII on the backend.

### Accessibility (WCAG 2.2 AA)
- Semantic landmarks (`<header>`, `<aside>`, `<nav>`, `<main>`, `<section>`) and a keyboard **Skip to main content** link.
- AQI severity is never conveyed by color alone—every gauge and alert pairs color with an icon and explicit text category.
- `tabular-nums` (`JetBrains Mono`) prevents numeric layout jitter across live metrics and tables.
- Interactive **Data Table** toggle on the AQI Trend chart provides a screen-reader-friendly alternative to SVG graphs.
- Respects `prefers-reduced-motion` across animations and transitions.

---

## Installation & Deployment

### Prerequisites
- Node.js `>= 20` (tested on Node 22)
- npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` (or configure secrets in your hosting environment):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
APP_URL="http://localhost:3000"
PORT="3000"
ALLOWED_ORIGINS=""
```

### 3. Run in Development
Starts the unified Express + Vite middleware server on port `3000`:
```bash
npm run dev
```

### 4. Build & Run in Production
```bash
npm run build
npm start
```

---

## Testing & Verification

Run TypeScript static type-checking and the automated test suite:

```bash
npm run lint
npm test
```

Test coverage across `/tests`:
- **`tests/security.test.ts`**: HTML/script stripping, prompt-injection detection, community PII/URL moderation, profile ID and coordinate validation.
- **`tests/impact.test.ts`**: US EPA AQI tier classification, monthly/yearly CO₂ math consistency, and out-of-range input clamping.
- **`tests/ai_validation.test.ts`**: Routine safety overrides when AQI >= 151, optimal/peak outdoor window detection, and honest missing-key error propagation.
- **`tests/accessibility_ui.test.ts`**: HTML metadata, Tailwind v4 `@custom-variant dark`, `prefers-reduced-motion`, chart data-table alternative, skip link, and zero client-side key exposure.
- **`tests/api.test.ts`**: Live Express integration tests for `/api/health`, `/api/locations/search`, `/api/impact/calculate`, coordinate rejection, full `PUT -> GET -> DELETE` profile lifecycle, rate-limit `429` enforcement, persistent per-profile community deduplication, and CORS enforcement.

---

## Demonstration Flow

1. **Choose Location**: Use the top-bar city selector to switch between Kolkata, New Delhi, London, or search any global city via Open-Meteo Geocoding.
2. **Inspect Live Telemetry**: Review the US AQI gauge, PM2.5/PM10 sparklines, trace gases, and toggle between the 24-hour/5-day chart and its accessible data table.
3. **Consult the AI Assistant**: Ask *"Is it safe to go outside today?"* to inspect the structured environmental context, rationale, and low-budget alternatives.
4. **Plan the Day**: Open **Daily Planner**, adjust morning departure / evening return times, and generate a custom Gemini AI routine.
5. **Optimize Indoors & Mobility**: Review live ventilation timing and the houseplant myth comparison in **Indoor Air Optimizer**, then compare commute emissions and PM2.5 exposure in **Sustainable Mobility**.
6. **Quantify Impact & Engage Locally**: Adjust sliders in **Impact Calculator** to see annual CO₂ savings, and submit or confirm a local observation in **Community**.
