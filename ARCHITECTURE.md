# AirAware AI — System Architecture

AirAware AI separates browser presentation from external telemetry, Gemini AI inference, input moderation, and atomic persistence through a clean, layered TypeScript architecture.

## High-Level Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["Browser Client (React 19 + TypeScript + Vite 8)"]
    UI["Views & Components<br/>Landing · Dashboard (Gauge/Metrics/Trend) · AI Assistant<br/>Daily Planner · Indoor · Mobility · Impact · Community · Profile"]
    EB["ErrorBoundary & Route-Level Lazy Suspense"]
    API["Typed REST Client (src/services/api.ts)<br/>Sends X-Profile-Id & JSON payloads"]
    UI --> EB --> API
  end

  subgraph Server["Express 4 Backend (server.ts — Port 3000)"]
    SEC["Security & Error Layer (server/security.ts)<br/>Security Headers · Origin CORS · Rate Limiters (90/25/15)<br/>Plain-Text Sanitization · Prompt-Injection Guard · JSON Error Handler"]
    subgraph Routers["Modular API Routers (server/routes/*)"]
      R1["environmentRoutes.ts"]
      R2["aiRoutes.ts"]
      R3["profileRoutes.ts"]
      R4["impactRoutes.ts"]
      R5["communityRoutes.ts"]
    end
    SEC --> Routers
  end

  subgraph Services["Domain Services & Persistence"]
    ENV["environmentalService.ts<br/>10m Coordinate Cache + Provenance Tagging"]
    GEM["geminiService.ts<br/>@google/genai (gemini-4-hydrogen) + JSON Schema Parser"]
    STR["storeService.ts<br/>Serialized Atomic File Writes (data/airaware-store.json)"]
    IMP["impactCalculator.ts<br/>Deterministic CO₂ Engine"]
  end

  subgraph External["External APIs (Server-to-Server Only)"]
    OM["Open-Meteo Air Quality, Weather & Geocoding APIs"]
    GM["Google Gemini API (GEMINI_API_KEY)"]
  end

  API -->|HTTPS / REST /api/*| SEC
  R1 --> ENV --> OM
  R2 --> GEM --> GM
  R2 --> ENV
  R3 --> STR
  R4 --> IMP
  R5 --> STR
```

---

## Trust Boundaries & Data Flow

1. **Client-to-Server Boundary**:
   - The React SPA never stores or transmits `GEMINI_API_KEY` and never imports `@google/genai`.
   - All telemetry lookups, AI reasoning, community moderation, and preference mutations pass through `/api/*` with `X-Profile-Id` validation, origin-checked CORS (`corsMiddleware`), and sliding-window per-IP rate limiters.
   - Malformed JSON payloads (`SyntaxError`) and unexpected runtime failures are caught by `jsonErrorHandler` and `globalErrorHandler`, returning sanitized JSON `{ error }` payloads with zero stack-trace exposure.

2. **Telemetry Provenance Flow (`environmentalService.ts`)**:
   - Coordinates are validated with `isValidCoord(lat, lon)` before cache lookup or external fetch.
   - Open-Meteo Air Quality and Weather responses are cached per rounded coordinate (`lat,lon`) for 10 minutes.
   - Every response carries explicit provenance (`source: 'live' | 'cached' | 'fallback'` and `isStale`), ensuring offline baselines are never misrepresented as live measurements.

3. **GenAI Grounding & Schema Validation (`geminiService.ts`)**:
   - User questions are stripped of control chars/HTML (`sanitizePlainText`), screened against instruction-override patterns (`detectPromptInjection`), and wrapped inside `<user_query>` tags alongside verified telemetry and household profile context.
   - Model responses use structured `responseSchema` JSON and are passed through `parseAndValidateAssistantResponse` / `parseAndValidateRoutineResponse` before reaching the frontend.

4. **Atomic Persistence (`storeService.ts`)**:
   - Household profiles, moderated community observations, and per-profile deduplicated report verifications / challenge joins are serialized through an async mutation queue (`enqueueMutation`) using temporary-file writes + `fs.rename` atomic replacement.
