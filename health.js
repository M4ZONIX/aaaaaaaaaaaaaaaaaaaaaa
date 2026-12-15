import { getDreamPromptingConfig } from '../server/dream-prompting.js';
import { onlyMethod, sendJson } from '../server/http.js';

export default function handler(req, res) {
  if (!onlyMethod(req, res, 'GET')) return;
  const { apiKey } = getDreamPromptingConfig();
  return sendJson(res, 200, { ok: true, provider: 'DreamPrompting', configured: Boolean(apiKey) });
}
