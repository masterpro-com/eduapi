// Platform-wide highlight-to-translate handler for Article Edu.
// Uses Google AI Studio (GEMINI_API_KEY Secret) with D1 cache + high-quota fallback.
// Does NOT touch Cloudflare Workers AI (env.AI), which is reserved for UzFPS AI chat.

const MAX_TEXT_LEN = 1200;
const MAX_CTX_LEN = 400;

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function ensureCacheTable(db) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS translation_cache (
        cache_key TEXT PRIMARY KEY,
        source_text TEXT NOT NULL,
        target_lang TEXT NOT NULL,
        translation TEXT NOT NULL,
        model TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
    )
    .run();
}

async function callGoogleAi(apiKey, model, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 512,
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`HTTP ${res.status}: ${errText.slice(0, 200)}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const parts = Array.isArray(data?.candidates?.[0]?.content?.parts)
    ? data.candidates[0].content.parts
    : [];
  const answerParts = parts.filter((p) => typeof p?.text === 'string' && !p.thought);
  const text = (answerParts.length > 0 ? answerParts : parts)
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('')
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, '')
    .trim();
  if (!text) throw new Error('Empty translation response');
  return text;
}

export async function handleTranslate(request, env, json) {
  if (request.method.toUpperCase() !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'Invalid JSON body' }, 400);
  }

  const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
  if (!rawText) {
    return json({ ok: false, error: 'Text is required' }, 400);
  }
  if (rawText.length > MAX_TEXT_LEN) {
    return json({ ok: false, error: `Text too long (max ${MAX_TEXT_LEN} chars)` }, 400);
  }

  const targetLang = String(body?.targetLang || 'uz').trim().toLowerCase().slice(0, 16) || 'uz';
  const sourceLang = String(body?.sourceLang || 'auto').trim().toLowerCase().slice(0, 16) || 'auto';
  const context = typeof body?.context === 'string' ? body.context.trim().slice(0, MAX_CTX_LEN) : '';

  const cacheKey = await sha256Hex(`v2|${sourceLang}|${targetLang}|${rawText.toLowerCase()}|${context.toLowerCase()}`);

  try {
    await ensureCacheTable(env.DB);
    const cached = await env.DB.prepare(
      'SELECT translation, model FROM translation_cache WHERE cache_key = ? LIMIT 1',
    )
      .bind(cacheKey)
      .first();
    if (cached?.translation) {
      return json(
        { ok: true, translation: cached.translation, model: cached.model, cached: true },
        200,
        300,
      );
    }
  } catch {
    // Proceed even if cache read fails
  }

  const apiKey = String(env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return json({ ok: false, error: 'Translation service is not configured yet' }, 503);
  }

  const langName = targetLang === 'uz'
    ? 'Uzbek (Latin script)'
    : targetLang === 'en'
      ? 'English'
      : targetLang === 'ru'
        ? 'Russian'
        : targetLang;

  const prompt = [
    `Translate the following highlighted text into natural, accurate ${langName}.`,
    sourceLang !== 'auto' ? `Source language hint: ${sourceLang}.` : '',
    context ? `Context (for meaning only, do NOT translate the context): "${context}"` : '',
    'Return ONLY the translation itself with no quotes, markdown, or extra explanation.',
    '',
    rawText,
  ]
    .filter(Boolean)
    .join('\n');

  const primary = String(env.TRANSLATE_PRIMARY_MODEL || 'gemma-4-31b-it').trim();
  const fallback = String(env.TRANSLATE_FALLBACK_MODEL || 'gemini-3.5-flash-lite').trim();
  const models = [primary, fallback].filter((m, idx, arr) => m && arr.indexOf(m) === idx);

  let translation = null;
  let usedModel = null;
  let lastErr = null;

  for (const model of models) {
    try {
      translation = await callGoogleAi(apiKey, model, prompt);
      usedModel = model;
      break;
    } catch (err) {
      lastErr = err;
    }
  }

  if (!translation) {
    const status = lastErr?.status === 429 ? 429 : 502;
    return json({ ok: false, error: 'Translation temporarily unavailable' }, status);
  }

  try {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO translation_cache (cache_key, source_text, target_lang, translation, model, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
      .bind(cacheKey, rawText, targetLang, translation, usedModel, new Date().toISOString())
      .run();
  } catch {
    // Non-fatal cache write error
  }

  return json({ ok: true, translation, model: usedModel, cached: false }, 200);
}
