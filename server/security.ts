import type { NextFunction, Request, Response } from 'express';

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
  { re: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i, reason: 'Please do not include email addresses for privacy protection.' },
  { re: /(?:\+?\d[\s.-]?){8,14}\d/, reason: 'Please do not include phone numbers for privacy protection.' },
];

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

export function moderateCommunityText(text: string): { ok: boolean; reason?: string } {
  const cleaned = sanitizePlainText(text, 400);
  if (cleaned.length < 10) {
    return { ok: false, reason: 'Please provide at least 10 characters describing what you observed.' };
  }
  for (const check of PII_OR_SPAM_PATTERNS) {
    if (check.re.test(cleaned)) {
      return { ok: false, reason: check.reason };
    }
  }
  return { ok: true };
}

export function isValidProfileId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(id);
}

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

interface RateBucket {
  timestamps: number[];
}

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

  return (req: Request, res: Response, next: NextFunction) => {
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
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
        retryAfterSeconds,
      });
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);
    next();
  };
}

export function corsMiddleware(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (!origin) {
    return next();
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
    return res.status(isAllowed ? 204 : 403).end();
  }

  if (!isAllowed && req.path.startsWith('/api/')) {
    return res.status(403).json({ error: 'Origin not permitted.' });
  }

  next();
}

export function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  next();
}
