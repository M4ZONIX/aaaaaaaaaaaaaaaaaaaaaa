import { getDreamPromptingConfig } from '../server/dream-prompting.js';
import { onlyMethod, sameOrigin, sendJson } from '../server/http.js';

export default async function handler(req, res) {
  if (!onlyMethod(req, res, 'GET')) return;
  if (!sameOrigin(req, res)) return;

  const { apiKey, baseUrl, defaultModel } = getDreamPromptingConfig();
  if (!apiKey) return sendJson(res, 200, { models: [{ id: 'auto', name: 'انتخاب خودکار مدل' }], defaultModel, configured: false });

  try {
    const response = await fetch(`${baseUrl}/models`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
        'User-Agent': 'HamyarAI/1.0 (Vercel Serverless App)',
      },
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw new Error('Model list unavailable');
    const payload = await response.json();
    const raw = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : Array.isArray(payload?.models) ? payload.models : [];
    const models = raw
      .map((item) => typeof item === 'string' ? { id: item, name: item } : ({ id: item?.id, name: item?.name || item?.id }))
      .filter((item) => typeof item.id === 'string' && /^[a-zA-Z0-9._:/-]{1,140}$/.test(item.id))
      .slice(0, 100);
    const all = [{ id: 'auto', name: 'انتخاب خودکار مدل (پیشنهادی)' }, ...models.filter((item) => item.id !== 'auto')];
    return sendJson(res, 200, { models: all, defaultModel, configured: true }, { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' });
  } catch {
    return sendJson(res, 200, { models: [{ id: 'auto', name: 'انتخاب خودکار مدل' }], defaultModel, configured: true, modelListUnavailable: true });
  }
}
