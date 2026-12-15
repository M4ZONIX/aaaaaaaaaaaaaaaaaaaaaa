const DEFAULT_BASE_URL = 'https://dreamprompting.com/api/v1';

export function getDreamPromptingConfig() {
  const apiKey = process.env.DREAM_PROMPTING_API_KEY?.trim();
  const baseUrl = (process.env.DREAM_PROMPTING_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const defaultModel = process.env.DREAM_PROMPTING_DEFAULT_MODEL?.trim() || 'auto';
  return { apiKey, baseUrl, defaultModel };
}

export function normalizeModel(value, fallback = 'auto') {
  if (typeof value !== 'string' || !value.trim()) return fallback;
  const model = value.trim();
  if (model.length > 140 || !/^[a-zA-Z0-9._:/-]+$/.test(model)) return fallback;
  return model;
}

export async function callDreamPrompting({ messages, model }) {
  const { apiKey, baseUrl } = getDreamPromptingConfig();
  if (!apiKey) {
    const error = new Error('کلید API در تنظیمات سرور ثبت نشده است.');
    error.status = 503;
    error.code = 'API_NOT_CONFIGURED';
    throw error;
  }

  let upstream;
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'User-Agent': 'HamyarAI/1.0 (Vercel Serverless App)',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.65,
        max_tokens: 1400,
      }),
      signal: AbortSignal.timeout(24_000),
    });
  } catch (cause) {
    const error = new Error(cause?.name === 'TimeoutError' ? 'زمان پاسخ‌گویی هوش مصنوعی تمام شد؛ دوباره تلاش کن.' : 'ارتباط با سرویس هوش مصنوعی برقرار نشد.');
    error.status = 504;
    error.code = 'UPSTREAM_UNAVAILABLE';
    throw error;
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const upstreamMessage = data?.error?.message || data?.message || '';
    let message = 'سرویس هوش مصنوعی موقتاً نتوانست پاسخ دهد.';
    if (upstream.status === 401) message = 'کلید API معتبر نیست؛ مقدار آن را در تنظیمات Vercel بررسی کن.';
    else if (upstream.status === 429) message = 'سهمیه یا محدودیت درخواست سرویس هوش مصنوعی پر شده است؛ کمی بعد دوباره امتحان کن.';
    else if (upstream.status === 503) message = 'در حال حاضر هیچ مدل فعالی در سرویس در دسترس نیست.';
    else if (upstream.status === 400) message = 'درخواست برای مدل انتخاب‌شده پذیرفته نشد؛ مدل دیگری را امتحان کن.';
    const error = new Error(message);
    error.status = upstream.status >= 500 ? 502 : upstream.status;
    error.code = 'UPSTREAM_ERROR';
    error.upstreamMessage = String(upstreamMessage).slice(0, 240);
    throw error;
  }

  const content = data?.choices?.[0]?.message?.content;
  const reply = typeof content === 'string'
    ? content.trim()
    : Array.isArray(content)
      ? content.map((part) => typeof part?.text === 'string' ? part.text : '').join('').trim()
      : '';

  if (!reply) {
    const error = new Error('پاسخ خالی از سرویس دریافت شد؛ لطفاً دوباره تلاش کن.');
    error.status = 502;
    error.code = 'EMPTY_UPSTREAM_RESPONSE';
    throw error;
  }

  return {
    reply,
    model: data?.model || model,
    provider: data?.provider || null,
    usage: data?.usage || null,
  };
}
