const buckets = globalThis.__hamyarAiRateBuckets || (globalThis.__hamyarAiRateBuckets = new Map());

export function sendJson(res, status, payload, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [key, value] of Object.entries(extraHeaders)) res.setHeader(key, value);
  res.end(JSON.stringify(payload));
}

export function onlyMethod(req, res, allowed) {
  if (req.method === allowed) return true;
  res.setHeader('Allow', allowed);
  sendJson(res, 405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'روش درخواست پشتیبانی نمی‌شود.' } });
  return false;
}

export function sameOrigin(req, res) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin || !host) return true;
  try {
    if (new URL(origin).host === host) return true;
  } catch {
    // Reject malformed Origin headers.
  }
  sendJson(res, 403, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'مبدأ این درخواست مجاز نیست.' } });
  return false;
}

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length) return forwarded.split(',')[0].trim().slice(0, 80);
  return req.socket?.remoteAddress || 'unknown';
}

export function rateLimit(req, limit = 12, windowMs = 60_000) {
  const now = Date.now();
  const key = `${getClientIp(req)}:chat`;
  let entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) entry = { count: 0, resetAt: now + windowMs };
  entry.count += 1;
  buckets.set(key, entry);

  // Keep the per-instance map bounded on long-lived function instances.
  if (buckets.size > 2_000) {
    for (const [bucketKey, value] of buckets) {
      if (value.resetAt <= now || buckets.size > 1_500) buckets.delete(bucketKey);
      if (buckets.size <= 1_500) break;
    }
  }
  return { allowed: entry.count <= limit, remaining: Math.max(0, limit - entry.count), resetAt: entry.resetAt };
}

export function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  return {};
}

export function isJsonContentType(req) {
  return String(req.headers['content-type'] || '').toLowerCase().includes('application/json');
}
