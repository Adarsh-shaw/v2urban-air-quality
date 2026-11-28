import type { NextFunction, Request, Response } from 'express';
import type { LocationInfo } from '../src/types/airaware.ts';

const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HTML_TAG_RE = /<[^>]*>/g;
const SCRIPT_URI_RE = /(?:javascript|data|vbscript)\s*:/gi;

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|previous\s+|prior\s+|above\s+)+instructions?/i,
  /disregard\s+(?:all\s+|previous\s+|system\s+)+prompts?/i,
  /reveal\s+(?:your\s+)?(?:system\s+prompt|hidden\s+instructions|api\s*key|env)/i,
  /you\s+are\s+now\s+(?:in\s+)?developer\s+mode/i,
  /override\s+safety\s+(?:rules|filters|policy)/i,
  /pretend\s+you\s+have\s+no\s+restrictions/i,
];

const PII_OR_SPAM_PATTERNS: Array<{ re: RegExp; reason: string }> = [
  { re: /https?:\/\/|www\./i, reason: 'External links are not permitted in community reports.' },
  {
    re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i,
    reason: 'Please do not include email addresses for privacy protection.',
  },
  {
    re: /(?:\+?\d[\s.-]?){8,14}\d/,
    reason: 'Please do not include phone numbers for privacy protection.',
  },
];

/**
 * Strips control characters, HTML tags, unsafe script URI schemes, and normalizes whitespace.
 */
export function sanitizePlainText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(CONTROL_CHARS_RE, '')
    .replace(HTML_TAG_RE, '')
    .replace(SCRIPT_URI_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Checks user queries for instruction-override or prompt-injection attempts before LLM invocation.
 */
export function detectPromptInjection(query: string): { safe: boolean; reason?: string } {
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(query)) {
      return {
        safe: false,
        reason:
          'Your message appears to contain instruction-override phrasing. Please ask a genuine air quality, health protection, indoor air, or sustainability question.',
      };
    }
  }
  return { safe: true };
}

/**
 * Screens user-submitted text (aliases, locations, descriptions) for external URLs, emails, or phone numbers.
 */
export function containsDisallowedPiiOrLinks(text: string): { ok: boolean; reason?: string } {
  const cleaned = sanitizePlainText(text, 400);
  for (const check of PII_OR_SPAM_PATTERNS) {
    if (check.re.test(cleaned)) {
      return { ok: false, reason: check.reason };
    }
  }
  return { ok: true };
}

/**
 * Moderates community observation descriptions for minimum length, PII, and spam links.
 */
export function moderateCommunityText(text: string): { ok: boolean; reason?: string } {
  const cleaned = sanitizePlainText(text, 400);
  if (cleaned.length < 10) {
    return { ok: false, reason: 'Please provide at least 10 characters describing what you observed.' };
  }
  return containsDisallowedPiiOrLinks(cleaned);
}

/**
 * Validates opaque client-generated profile identifiers (`X-Profile-Id`).
 */
export function isValidProfileId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(id);
}

/**
 * Extracts a validated `X-Profile-Id` header if present and well-formed.
 */
export function extractOptionalProfileId(req: Request): string | undefined {
  const raw = req.headers['x-profile-id'];
  return isValidProfileId(raw) ? raw : undefined;
}

/**
 * Validates geographic latitude (-90..90) and longitude (-180..180).
 */
export function isValidCoord(lat: unknown, lon: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

/**
 * Normalizes and validates an untrusted location payload, falling back cleanly if coordinates are missing or invalid.
 */
export function extractLocationFromPayload(
  rawLocation: unknown,
  fallback: LocationInfo
): LocationInfo {
  if (!rawLocation || typeof rawLocation !== 'object') {
    return fallback;
  }
  const loc = rawLocation as Record<string, unknown>;
  if (!isValidCoord(loc.latitude, loc.longitude)) {
    return fallback;
  }
  return {
    id: sanitizePlainText(loc.id, 40) || 'custom',
    name: sanitizePlainText(loc.name, 60) || 'Selected City',
    region: sanitizePlainText(loc.region, 60) || '',
    country: sanitizePlainText(loc.country, 60) || '',
    latitude: loc.latitude as number,
    longitude: loc.longitude as number,
  };
}

interface RateBucket {
  timestamps: number[];
}

/**
 * Creates a sliding-window in-memory rate limiter keyed by client IP and route group.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}) {
  const buckets = new Map<string, RateBucket>();

  // Periodic cleanup every 5 minutes to prevent unbounded memory growth
  const cleanupTimer = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, bucket] of buckets.entries()) {
      bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);
      if (bucket.timestamps.length === 0) {
        buckets.delete(key);
      }
    }
  }, 5 * 60 * 1000);
  cleanupTimer.unref?.();

  return (req: Request, res: Response, next: NextFunction): void => {
    const clientIp =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';
    const key = `${options.keyPrefix}:${clientIp}`;
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const bucket = buckets.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader(
      'X-RateLimit-Remaining',
      String(Math.max(0, options.maxRequests - bucket.timestamps.length))
    );

    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
        retryAfterSeconds,
      });
      return;
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);
    next();
  };
}

/**
 * Enforces an explicit origin allowlist for browser cross-origin API requests.
 */
export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const allowedExtras = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const appUrl = process.env.APP_URL?.trim();
  let isAllowed = false;

  try {
    const parsed = new URL(origin);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.run.app') ||
      (appUrl && origin === new URL(appUrl).origin) ||
      allowedExtras.includes(origin)
    ) {
      isAllowed = true;
    }
  } catch {
    isAllowed = false;
  }

  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Profile-Id');
  }

  if (req.method === 'OPTIONS') {
    res.status(isAllowed ? 204 : 403).end();
    return;
  }

  if (!isAllowed && req.path.startsWith('/api/')) {
    res.status(403).json({ error: 'Origin not permitted.' });
    return;
  }

  next();
}

/**
 * Applies defensive HTTP security headers without breaking iframe hosting.
 */
export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  next();
}

/**
 * Handles malformed JSON bodies gracefully with a sanitized 400 JSON response (never leaking stack traces).
 */
export function jsonErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    res.status(400).json({ error: 'Malformed JSON request body.' });
    return;
  }
  next(err);
}

/**
 * Fallback Express error handler ensuring internal error details and stack traces are never exposed.
 */
export function globalErrorHandler(
  _err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  res.status(500).json({ error: 'An unexpected server error occurred.' });
}
