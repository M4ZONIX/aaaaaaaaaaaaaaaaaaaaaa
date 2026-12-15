import { callDreamPrompting, getDreamPromptingConfig, normalizeModel } from '../server/dream-prompting.js';
import { isJsonContentType, onlyMethod, parseJsonBody, rateLimit, sameOrigin, sendJson } from '../server/http.js';

const SYSTEM_PROMPT = `تو «همیار»، یک دستیار هوش مصنوعی دقیق، مفید و خوش‌برخورد هستی. زبان پیش‌فرض پاسخ فارسی روان و طبیعی است؛ اگر کاربر به زبان دیگری نوشت، به همان زبان پاسخ بده. پاسخ‌ها را ساختارمند و متناسب با سؤال بنویس. اگر چیزی را نمی‌دانی، صادقانه بگو و اطلاعات ساختگی نساز. برای موضوعات حساس یا پرخطر با احتیاط پاسخ بده. از ادعای دسترسی به اینترنت، فایل‌ها یا اطلاعات شخصی کاربر خودداری کن مگر واقعاً در ورودی فراهم شده باشد. کدها را داخل بلوک کد بنویس.`;
const MAX_MESSAGES = 24;
const MAX_MESSAGE_CHARS = 8_000;
const MAX_TOTAL_CHARS = 32_000;

function cleanMessages(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > MAX_MESSAGES) return null;
  const messages = [];
  let total = 0;
  for (const item of input) {
    if (!item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string') return null;
    const content = item.content.trim();
    if (!content || content.length > MAX_MESSAGE_CHARS) return null;
    total += content.length;
    if (total > MAX_TOTAL_CHARS) return null;
    messages.push({ role: item.role, content });
  }
  if (messages[messages.length - 1]?.role !== 'user') return null;
  return messages;
}

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'POST')) return;
  if (!sameOrigin(req, res)) return;
  if (!isJsonContentType(req)) return sendJson(res, 415, { error: { code: 'JSON_REQUIRED', message: 'درخواست باید با قالب JSON ارسال شود.' } });
  const declaredLength = Number(req.headers['content-length'] || 0);
  if (Number.isFinite(declaredLength) && declaredLength > 64_000) return sendJson(res, 413, { error: { code: 'BODY_TOO_LARGE', message: 'حجم درخواست بیش از حد مجاز است.' } });

  const limit = rateLimit(req, 12, 60_000);
  res.setHeader('X-RateLimit-Limit', '12');
  res.setHeader('X-RateLimit-Remaining', String(limit.remaining));
  if (!limit.allowed) return sendJson(res, 429, { error: { code: 'RATE_LIMITED', message: 'درخواست‌ها خیلی سریع ارسال شده‌اند؛ یک دقیقه دیگر دوباره تلاش کن.' } }, { 'Retry-After': String(Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000))) });

  let body;
  try {
    body = parseJsonBody(req);
  } catch {
    return sendJson(res, 400, { error: { code: 'INVALID_JSON', message: 'ساختار درخواست معتبر نیست.' } });
  }

  const messages = cleanMessages(body.messages);
  if (!messages) return sendJson(res, 400, { error: { code: 'INVALID_MESSAGES', message: 'پیام‌ها خالی، بیش از حد طولانی یا نامعتبر هستند.' } });

  const { defaultModel } = getDreamPromptingConfig();
  const model = normalizeModel(body.model, defaultModel);

  try {
    const result = await callDreamPrompting({
      model,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
    });
    return sendJson(res, 200, {
      reply: result.reply,
      model: result.model,
      provider: result.provider,
      usage: result.usage ? { total_tokens: result.usage.total_tokens ?? null } : null,
    });
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : 500;
    return sendJson(res, status, {
      error: {
        code: error.code || 'INTERNAL_ERROR',
        message: error.message || 'خطای غیرمنتظره‌ای رخ داد.',
      },
    });
  }
}
