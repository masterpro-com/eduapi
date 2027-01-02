import { handleWordChain } from './word-chain.js';
import { handleTranslate } from './translate.js';
import { SEED_ARTICLES, SEED_GRAMMAR, SEED_LISTENING, SEED_SPEAKING } from './seed-content.js';
/**
 * eduapi.uzarticle.online — Dedicated Backend for Article Edu (Cloudflare Worker + D1 SQLite)
 *
 * Features:
 *   - Event-based delta sync (POST /sync/item, POST /sync/delete, POST /sync/user)
 *   - Email OR @username + Password auth (PBKDF2-SHA256)
 *   - Profile management (GET/PATCH /v1/me) & Public profiles (GET /v1/users/:handle)
 *   - Persisted user actions (likes & bookmarks)
 *   - 24/7 Edge Chat rooms
 *   - Content collections: articles, grammar, listening, media, playlists, shop, stats
 *
 * Required bindings / secrets:
 *   - D1 Database binding: DB
 *   - Secret: SYNC_SECRET  (set via `npx wrangler secret put SYNC_SECRET`)
 */

const COLLECTIONS = new Set([
  'articles',
  'grammar',
  'listening',
  'speaking',
  'media',
  'playlists',
  'shop',
  'stats',
]);

const DEFAULT_ROOMS = [
  { id: 'official', title: 'Article', subtitle: 'Service notifications & security', type: 'channel' },
  { id: 'support', title: 'Support', subtitle: 'help@uzarticle.online', type: 'support' },
  { id: 'ai_assistant', title: 'UzFPS AI', subtitle: 'English & IELTS tutor', type: 'ai' },
  { id: 'article_bot', title: 'Article Bot', subtitle: 'Notifications & commands', type: 'bot' },
  { id: 'wallet_bot', title: 'Wallet Bot', subtitle: 'Coins & transactions', type: 'bot' },
];


const RESERVED_USERNAMES = new Set([
  'admin', 'administrator', 'root', 'system', 'support', 'help', 'official', 'staff',
  'mod', 'moderator', 'security', 'verify', 'verified', 'article', 'uzarticle',
  'articleedu', 'uzfps', 'uzfpsai', 'api', 'eduapi', 'myaccount', 'wallet', 'news', 'bot',
  'google', 'youtube', 'telegram', 'meta', 'facebook', 'instagram', 'whatsapp', 'tiktok',
  'apple', 'microsoft', 'openai', 'gemini', 'chatgpt', 'claude', 'twitter', 'x',
  'amazon', 'netflix', 'spotify', 'discord', 'github', 'cloudflare', 'click', 'payme',
  'uzum', 'humo', 'uzcard'
]);

const STARTER_ARTICLES = [
  {
    id: 'starter_ielts_reading_1',
    slug: 'ielts-reading-skimming-scanning',
    title: 'IELTS Reading: Mastering Skimming and Scanning',
    excerpt: 'Save 15 minutes on Reading Passages 2 and 3 with structured paragraph mapping and keyword tracking.',
    content: 'Start every passage by reading the title, subtitles, and first sentence of each paragraph in under 2 minutes. Underline names, dates, numbers, and capitalized terms while skimming so you can jump straight to evidence when solving True/False/Not Given or Matching Headings questions. Always match meaning rather than copying exact words—IELTS relies heavily on paraphrasing and synonyms.',
    level: 'B2 · Reading',
    created_at: '2026-12-28T00:00:00Z'
  },
  {
    id: 'starter_vocab_1',
    slug: 'band-8-academic-vocabulary',
    title: '20 High-Impact Academic Words for Band 7.5+',
    excerpt: 'Replace repetitive verbs like "get", "show", and "good" with precise academic collocations.',
    content: 'Core upgrades for Writing Task 2: resilient (able to recover quickly), pragmatic (practical and realistic), mitigate (make less severe), coherent (logical and clear), exacerbate (make worse), ubiquitous (found everywhere), substantial (large in amount), and foster (encourage development). Practice writing one sentence per word linked to education, technology, or environment.',
    level: 'C1 · Vocabulary',
    created_at: '2026-12-27T00:00:00Z'
  },
  {
    id: 'starter_writing_1',
    slug: 'ielts-writing-task-2-structure',
    title: 'Writing Task 2 Blueprint: 4 Paragraphs That Score 7+',
    excerpt: 'A repeatable essay skeleton for Opinion, Discussion, and Problem-Solution prompts.',
    content: 'Paragraph 1 (Introduction, 2 sentences): Paraphrase the prompt and state your clear thesis. Paragraph 2 (Body 1, 4–5 sentences): Topic sentence, explanation, concrete example, and link back. Paragraph 3 (Body 2, 4–5 sentences): Second main argument with balanced reasoning. Paragraph 4 (Conclusion, 2 sentences): Restate your thesis in fresh words without adding new ideas.',
    level: 'B2 · Writing',
    created_at: '2026-12-26T00:00:00Z'
  }
];

const STARTER_GRAMMAR = [
  {
    id: 'starter_gram_1',
    title: 'Conditionals (Zero, First, Second, Third)',
    level: 'B1–B2',
    summary: 'How to choose the right "if" structure for facts, real possibilities, and past regrets.',
    content: 'Zero: If + present, present (general truths). First: If + present, will + verb (real future). Second: If + past, would + verb (unreal present/future). Third: If + had + V3, would have + V3 (past regret). Mixing these clearly boosts Grammatical Range in Speaking Part 3.'
  },
  {
    id: 'starter_gram_2',
    title: 'Articles: a, an, the, and Zero Article',
    level: 'A2–B2',
    summary: 'Fix the most common error made by Uzbek learners in IELTS essays.',
    content: 'Use "a/an" for a singular countable noun mentioned for the first time. Use "the" when both listener and speaker know the specific item (the sun, the report we read). Use zero article for general plurals and uncountable nouns (Education matters, Cars cause traffic).'
  }
];

const STARTER_LISTENING = [
  {
    id: 'starter_lis_1',
    title: 'Section 1 Practice: Hotel & Course Booking',
    level: 'A2–B1',
    description: 'Focus on spelling names, dates, postcodes, and catching self-corrections like "Oh sorry, I meant Tuesday."',
    audio_url: ''
  },
  {
    id: 'starter_lis_2',
    title: 'Section 4 Strategy: Following Academic Lectures',
    level: 'B2–C1',
    description: 'Listen for signpost phrases such as "firstly", "however", "in contrast", and "the key point is" to track transitions.',
    audio_url: ''
  }
];

async function generateAutoUsername(env) {
  for (let i = 0; i < 12; i++) {
    const num = Math.floor(1000 + Math.random() * 90000);
    const candidate = `article_user${num}`;
    const exists = await env.DB.prepare('SELECT id FROM users WHERE lower(username) = ? LIMIT 1').bind(candidate).first();
    if (!exists) return candidate;
  }
  return `article_user${Date.now().toString().slice(-6)}`;
}


async function reclaimUsernameIfTaken(env, desiredUsername, excludeUserId = '') {
  if (!desiredUsername) return null;
  const conflict = await env.DB.prepare(
    'SELECT id, username FROM users WHERE lower(username) = ? AND id <> ? LIMIT 1'
  ).bind(desiredUsername.toLowerCase(), excludeUserId).first();
  if (!conflict) return null;
  const stem = desiredUsername.toLowerCase().slice(0, 20);
  let nextName = '';
  for (let n = 1; n <= 999; n++) {
    const candidate = `${stem}${n}`;
    const taken = await env.DB.prepare('SELECT id FROM users WHERE lower(username) = ? LIMIT 1').bind(candidate).first();
    if (!taken) { nextName = candidate; break; }
  }
  if (!nextName) nextName = `${stem}${Date.now().toString().slice(-4)}`;
  const ts = nowIso();
  await env.DB.prepare('UPDATE users SET username = ?, updated_at = ? WHERE id = ?').bind(nextName, ts, conflict.id).run();
  await env.DB.prepare(
    `INSERT INTO chat_messages (id, room, owner_user_id, sender_id, sender_name, text, created_at)
     VALUES (?, 'official', ?, 'service_article', 'Article', ?, ?)`
  ).bind(
    `srv_${randomHex(8)}`,
    conflict.id,
    `Your username @${conflict.username} was reassigned by Article administration. Your new username is @${nextName}.`,
    ts
  ).run().catch(() => {});
  return { previous_user_id: conflict.id, old_username: conflict.username, reassigned_to: nextName };
}

async function getAdminSession(request, env) {
  const tok = String(request.headers.get('X-Admin-Token') || '').trim();
  if (!tok) return null;
  try {
    const row = await env.DB.prepare(
      `SELECT a.token, a.user_id, a.expires_at, u.role
       FROM admin_sessions a
       JOIN users u ON u.id = a.user_id
       WHERE a.token = ?
       LIMIT 1`
    ).bind(tok).first();
    if (!row || row.role !== 'admin') return null;
    if (new Date(row.expires_at).getTime() < Date.now()) {
      await env.DB.prepare('DELETE FROM admin_sessions WHERE token = ?').bind(tok).run();
      return null;
    }
    return row;
  } catch {
    return null;
  }
}

function buildAdminPanelHtml(adminToken, expiresAt) {
  const badgeSvg = '<svg width="16" height="16" viewBox="0 0 24 24" style="vertical-align:middle;margin-left:4px"><defs><linearGradient id="tgV" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2AABEE"/><stop offset="100%" stop-color="#229ED9"/></linearGradient></defs><path fill="url(#tgV)" d="M12 1.8l2.5 1.8 3.1-.3 1.4 2.8 2.8 1.4-.3 3.1L23.3 13l-1.8 2.5.3 3.1-2.8 1.4-1.4 2.8-3.1-.3L12 24.3l-2.5-1.8-3.1.3-1.4-2.8-2.8-1.4.3-3.1L.7 13l1.8-2.5-.3-3.1 2.8-1.4 1.4-2.8 3.1.3z" transform="scale(0.92) translate(1,0)"/><path fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" d="M7.8 12.6l2.8 2.8 5.8-6"/></svg>';
  return `
<div class="card" style="border-color:rgba(42,171,238,0.45)">
  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
    <div>
      <h2 style="margin:0">Temporary Admin Panel ${badgeSvg}</h2>
      <p class="sub" style="margin:4px 0 0">Session expires: ${expiresAt.slice(11,16)} UTC. Exiting wipes this panel & revokes the temporary key.</p>
    </div>
    <button class="btn danger sm" onclick="window.__exitAdmin && window.__exitAdmin()">Exit Admin</button>
  </div>
  <hr style="border:0;border-top:1px solid rgba(148,163,184,0.2);margin:14px 0" />
  <h3 style="margin:0 0 8px;font-size:14px">Create Verified + Premium Account / Channel</h3>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <input id="admName" placeholder="Full Name or Channel" />
    <input id="admUser" placeholder="@username (reserved allowed)" />
    <input id="admEmail" placeholder="email@example.com" />
    <input id="admPass" type="password" placeholder="Password (min 6)" />
  </div>
  <button class="btn" onclick="window.__admCreateUser()">Create Verified + Premium</button>
  <div id="admMsg" class="msg"></div>
  <h3 style="margin:18px 0 8px;font-size:14px">Publish Content (Article / Grammar / Listening)</h3>
  <select id="admCol" style="width:100%;background:#0f172a;color:#f8fafc;border:1px solid rgba(148,163,184,0.2);border-radius:12px;padding:10px;margin-bottom:8px">
    <option value="articles">Article / Reading / Vocabulary</option>
    <option value="grammar">Grammar Lesson</option>
    <option value="listening">Listening Item</option>
  </select>
  <input id="admTitle" placeholder="Title" style="margin-bottom:8px" />
  <input id="admLevel" placeholder="Level (e.g. B2 · Reading)" style="margin-bottom:8px" />
  <textarea id="admBody" rows="3" placeholder="Content body..."></textarea>
  <button class="btn secondary" onclick="window.__admPublish()">Publish to D1</button>
  <h3 style="margin:18px 0 8px;font-size:14px">Users</h3>
  <div id="admUsers"><p class="sub">Loading...</p></div>
</div>`;
}


async function ensureWallet(env, userId) {
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO user_wallet (user_id, coins, xp, streak, last_study_date, last_spin_date, updated_at)
     VALUES (?, 100, 0, 0, '', '', ?)
     ON CONFLICT(user_id) DO NOTHING`
  ).bind(userId, ts).run();
  return env.DB.prepare(
    'SELECT user_id, coins, xp, streak, last_study_date, last_spin_date, updated_at FROM user_wallet WHERE user_id = ? LIMIT 1'
  ).bind(userId).first();
}

const ALLOWED_ORIGINS = new Set([
  'https://uzarticle.online',
  'https://myaccount.uzarticle.online',
  'https://eduapi.uzarticle.online',
  'https://docs.uzarticle.online',
]);

let _activeOrigin = 'https://eduapi.uzarticle.online';

const CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Sync-Secret, X-Admin-Token',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function json(data, status = 200, cacheSec = 0) {
  const headers = {
    ...CORS_HEADERS,
    'Access-Control-Allow-Origin': _activeOrigin,
    'Vary': 'Origin',
    'Content-Type': 'application/json; charset=utf-8',
  };
  if (cacheSec > 0) {
    headers['Cache-Control'] = `public, max-age=${cacheSec}, stale-while-revalidate=${cacheSec * 2}`;
  } else {
    headers['Cache-Control'] = 'no-store';
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function nowIso() {
  return new Date().toISOString();
}

function randomHex(bytes = 16) {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function normalizeUsername(raw) {
  const clean = String(raw || '').trim().toLowerCase().replace(/^@+/, '');
  return clean.replace(/[^a-z0-9_]/g, '').slice(0, 24);
}

function isValidUsername(u) {
  return /^[a-z0-9_]{3,24}$/.test(u);
}

function sanitizeAvatarUrl(raw) {
  const u = String(raw || '').trim();
  if (!u) return '';
  if (u.startsWith('https://') || u.startsWith('http://')) return u.slice(0, 500);
  return '';
}

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    username: row.username || '',
    avatar_url: row.avatar_url || '',
    bio: row.bio || '',
    verified: Boolean(row.verified),
    is_premium: Boolean(row.is_premium),
    created_at: row.created_at,
  };
}

function selfUser(row) {
  return {
    ...publicUser(row),
    email: row.email,
    phone: row.phone || '',
    role: row.role || 'user',
  };
}

async function hashPassword(password, saltHex) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 100000,
      hash: 'SHA-256',
    },
    key,
    256
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

function timingSafeEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length || sa.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

function extractBearer(request) {
  const auth = String(request.headers.get('Authorization') || '').trim();
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

function isSyncAuthorized(request, env) {
  const secret = String(env.SYNC_SECRET || '').trim();
  if (!secret) return false;
  const headerSecret = String(request.headers.get('X-Sync-Secret') || '').trim();
  const bearer = extractBearer(request);
  return timingSafeEqual(headerSecret, secret) || timingSafeEqual(bearer, secret);
}

async function getSessionUser(request, env) {
  const token = extractBearer(request);
  if (!token) return null;
  let row = null;
  try {
    row = await env.DB.prepare(
      `SELECT u.id, u.name, u.username, u.email, u.phone, u.avatar_url, u.bio, u.verified, u.is_premium, u.role, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?
       LIMIT 1`
    ).bind(token).first();
  } catch {
    row = await env.DB.prepare(
      `SELECT u.id, u.name, u.username, u.email, u.phone, u.avatar_url, u.bio, u.verified, 0 AS is_premium, u.role, u.created_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?
       LIMIT 1`
    ).bind(token).first();
  }
  if (!row) return null;
  return { token, user: row };
}

async function readCollection(env, collection, limit = 500) {
  const { results } = await env.DB.prepare(
    'SELECT payload_json FROM content_items WHERE collection = ? ORDER BY updated_at DESC LIMIT ?'
  ).bind(collection, limit).all();
  const rows = (results || []).map((r) => {
    try { return JSON.parse(r.payload_json); } catch { return null; }
  }).filter(Boolean);
  if (rows.length === 0) {
    if (collection === 'articles') return STARTER_ARTICLES;
    if (collection === 'grammar') return STARTER_GRAMMAR;
    if (collection === 'listening') return SEED_LISTENING;
    if (collection === 'speaking') return SEED_SPEAKING;
  }
  return rows;
}

async function getCounts(env) {
  const { results } = await env.DB.prepare(
    'SELECT collection, COUNT(*) AS cnt FROM content_items GROUP BY collection'
  ).all();
  const counts = {};
  for (const col of COLLECTIONS) counts[col] = 0;
  for (const row of results || []) counts[row.collection] = Number(row.cnt || 0);
  const uRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM users').first();
  counts.users = Number(uRow?.cnt || 0);
  return counts;
}

async function logSync(env, eventType, collection, itemId) {
  await env.DB.prepare(
    'INSERT INTO sync_log (event_type, collection, item_id, created_at) VALUES (?, ?, ?, ?)'
  ).bind(eventType, collection, itemId, nowIso()).run();
}

async function generateBotReply(env, roomId, userText) {
  const clean = String(userText || '').trim();
  const lower = clean.toLowerCase();

  if (roomId === 'article_bot') {
    if (lower.startsWith('/start') || lower.startsWith('/help')) {
      return 'Welcome to Article Bot! Commands:\n• /stats — live platform counts\n• /help — show available commands';
    }
    if (lower.startsWith('/stats')) {
      const c = await getCounts(env);
      return `Live Article Edu Stats:\n• Articles: ${c.articles}\n• Media: ${c.media}\n• Grammar: ${c.grammar}\n• Listening: ${c.listening}\n• Users: ${c.users}`;
    }
    return 'Received! Use /stats for live platform numbers or /help for commands.';
  }

  if (roomId === 'wallet_bot') {
    if (lower.startsWith('/start') || lower.startsWith('/help')) {
      return 'Wallet Bot ready! Use /balance to check your status or visit uzarticle.online for coins & gifts.';
    }
    if (lower.startsWith('/balance')) {
      return 'Your wallet balance syncs from uzarticle.online. Check your web profile for live Coins & Gems.';
    }
    return 'Got it! Wallet transactions are securely managed at uzarticle.online.';
  }

  if (roomId === 'ai_assistant') {
    // UzFPS AI chat exclusively uses Cloudflare Workers AI (env.AI)
    // so highlight-to-translate (GEMINI_API_KEY) keeps its own separate quota.
    if (!env.AI) return 'AI binding topilmadi (Cloudflare -> Settings -> Bindings -> Workers AI: AI qo\'shing).';
    if (env.AI && typeof env.AI.run === 'function') {
      try {
        const model = String(env.UZFPS_AI_MODEL || '@cf/meta/llama-3.1-8b-instruct').trim();
        const result = await env.AI.run(model, {
          messages: [
            {
              role: 'system',
              content:
                [
                'You are UzFPS AI, the official built-in assistant and English/IELTS tutor for Article Edu.',
                'Reply in the same language as the user (Uzbek or English) in 2-5 clear, friendly sentences.',
                'Platform knowledge:',
                '- Article Edu is an English learning and reading platform with articles, grammar guides, listening/audio lessons, PDF study materials, vocabulary tools, Word Chain game, and highlight-to-translate.',
                '- Android App (Article Edu): daily learning hub for reading articles, listening, studying grammar & PDFs, playing Word Chain, chatting with UzFPS AI, and opening all media right inside the app.',
                '- Main Website (uzarticle.online): web portal for full account management, wallet (Coins & Gems), gifts, and web-only extras.',
                '- Download Page (download.uzarticle.online): official direct APK download page for the latest Article Edu Android release.',
                '- Docs Page (docs.uzarticle.online): official documentation, guides, release info, and help center.',
                '- Official Telegram contact: https://t.me/idiscoverycreator',
                'Rules:',
                '- Clearly explain whether a feature lives in the Android app, uzarticle.online, download.uzarticle.online, or docs.uzarticle.online when relevant.',
                '- Never mention internal infrastructure, databases, hosting providers, API keys, or backend code details.',
                '- Never invent prices, unannounced features, or dates you were not given.',
              ].join('\n'),
            },
            { role: 'user', content: clean.slice(0, 1500) },
          ],
          max_tokens: 420,
          temperature: 0.4,
        });
        const txt = String(result?.response || result?.text || '').trim();
        if (txt) return txt.slice(0, 1800);
      } catch (e) {
        return `AI debug error: ${String(e?.message || e)}`;
      }
    }
    if (lower.includes('grammar')) {
      return 'Quick Grammar Tip: Check subject-verb agreement and tense consistency first. Paste a sentence here and I will help refine it!';
    }
    if (lower.includes('writing') || lower.includes('ielts')) {
      return 'IELTS Writing Tip: Plan 4 clear paragraphs (Intro, Body 1, Body 2, Conclusion) and support each main idea with one concrete example.';
    }
    if (lower.includes('word') || lower.includes('vocab')) {
      return 'Daily B2/C1 Words:\n1. Resilient — able to recover quickly\n2. Pragmatic — practical and realistic\n3. Mitigate — make less severe\n4. Coherent — logical and clear\n5. Versatile — adaptable to many tasks';
    }
    return `I received: "${clean.slice(0, 120)}". Ask me about IELTS Writing, Grammar, or Vocabulary anytime!`;
  }

  return null;
}

const MEDIA_EXT_TYPE = {
  mp4: 'video', webm: 'video', mov: 'video', m4v: 'video',
  mp3: 'audio', wav: 'audio', m4a: 'audio', ogg: 'audio',
  pdf: 'pdf',
  jpg: 'image', jpeg: 'image', png: 'image', webp: 'image', gif: 'image',
};

function r2KeyToMediaItem(obj, baseUrl) {
  const key = String(obj.key || '');
  const fileName = key.split('/').pop() || key;
  const ext = (fileName.includes('.') ? fileName.split('.').pop() : '').toLowerCase();
  const type = MEDIA_EXT_TYPE[ext] || 'video';
  const cleanTitle = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/^\d{10,16}[_\-\s]*/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const sizeLabel = obj.size ? `${(obj.size / (1024 * 1024)).toFixed(1)} MB` : '';
  const typeLabel = type === 'pdf' ? 'PDF Study Material' : (type === 'video' ? 'Video Lesson' : (type === 'audio' ? 'Audio Lesson' : 'Media'));
  const url = `${baseUrl.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
  return {
    id: `r2_${key}`,
    title: cleanTitle || 'Study Material',
    description: [typeLabel, sizeLabel].filter(Boolean).join(' · '),
    media_url: url,
    media_type: type,
    level: 'All Levels',
    author_name: 'Article Edu',
    views_count: 0,
    poster_url: type === 'image' ? url : '',
    updated_at: obj.uploaded ? new Date(obj.uploaded).toISOString() : nowIso(),
    source: 'r2',
  };
}

async function listCombinedMedia(env) {
  const d1Items = await readCollection(env, 'media', 500);
  const seenUrls = new Set(d1Items.map((m) => String(m.media_url || m.url || '').trim()).filter(Boolean));
  const r2Items = [];
  if (env.MEDIA_R2 && typeof env.MEDIA_R2.list === 'function') {
    const baseUrl = String(env.MEDIA_BASE_URL || 'https://media.uzarticle.online').trim();
    let cursor = undefined;
    let guard = 0;
    do {
      const listed = await env.MEDIA_R2.list({ limit: 500, cursor });
      for (const obj of listed.objects || []) {
        const key = String(obj.key || '');
        if (!key || key.endsWith('/')) continue;
        const item = r2KeyToMediaItem(obj, baseUrl);
        if (!seenUrls.has(item.media_url)) {
          seenUrls.add(item.media_url);
          r2Items.push(item);
        }
      }
      cursor = listed.truncated ? listed.cursor : undefined;
      guard++;
    } while (cursor && guard < 5);
  }
  return [...d1Items, ...r2Items];
}

async function createSessionWithAlert(env, request, userId, body, isNewAccount = false) {
  const token = `edu_${randomHex(24)}`;
  const ts = nowIso();
  const deviceName = String(body?.device_name || '').trim().slice(0, 80) || 'Web / Unknown device';
  const osVersion = String(body?.os_version || '').trim().slice(0, 40) || '';
  const country = String(request.cf?.country || '').trim();
  const city = String(request.cf?.city || '').trim();
  const loc = [city, country].filter(Boolean).join(', ') || 'Unknown location';

  // Ensure optional device columns exist gracefully (try extended insert, fall back to base schema)
  try {
    await env.DB.prepare(
      'INSERT INTO sessions (token, user_id, device_name, os_version, location, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(token, userId, deviceName, osVersion, loc, ts).run();
  } catch {
    await env.DB.prepare(
      'INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)'
    ).bind(token, userId, ts).run();
  }

  // Push Telegram-style Service Notification into 'official' room
  const devLabel = osVersion ? `${deviceName} (${osVersion})` : deviceName;
  const noteText = isNewAccount
    ? `Welcome to Article Edu! Your account was created from ${devLabel} · ${loc}.`
    : `New login detected.\nDevice: ${devLabel}\nLocation: ${loc}\nTime: ${ts.slice(0, 16).replace('T', ' ')} UTC\n\nIf this wasn't you, open myaccount.uzarticle.online to terminate this session.`;

  await env.DB.prepare(
    `INSERT INTO chat_messages (id, room, owner_user_id, sender_id, sender_name, text, created_at)
     VALUES (?, 'official', ?, 'service_article', 'Article', ?, ?)`
  ).bind(`srv_${randomHex(8)}`, userId, noteText, ts).run();

  return token;
}


// ── Dynamic AI Key Pool & Full Hidden Admin Control Center ────────────────
const AI_PROVIDERS = {
  groq: {
    chatUrl: 'https://api.groq.com/openai/v1/chat/completions',
    modelsUrl: 'https://api.groq.com/openai/v1/models',
    defaultModel: 'openai/gpt-oss-20b',
    type: 'openai',
  },
  openai: {
    chatUrl: 'https://api.openai.com/v1/chat/completions',
    modelsUrl: 'https://api.openai.com/v1/models',
    defaultModel: 'gpt-4o-mini',
    type: 'openai',
  },
  openrouter: {
    chatUrl: 'https://openrouter.ai/api/v1/chat/completions',
    modelsUrl: 'https://openrouter.ai/api/v1/models',
    defaultModel: 'openai/gpt-4o-mini',
    type: 'openai',
  },
  together: {
    chatUrl: 'https://api.together.xyz/v1/chat/completions',
    modelsUrl: 'https://api.together.xyz/v1/models',
    defaultModel: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    type: 'openai',
  },
  deepseek: {
    chatUrl: 'https://api.deepseek.com/chat/completions',
    modelsUrl: 'https://api.deepseek.com/models',
    defaultModel: 'deepseek-chat',
    type: 'openai',
  },
  gemini: {
    chatUrl: 'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',
    modelsUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    defaultModel: 'gemini-2.5-flash',
    type: 'gemini',
  },
  custom: {
    chatUrl: '',
    modelsUrl: '',
    defaultModel: '',
    type: 'openai',
  },
};

const DEFAULT_SYSTEM_PROMPT = 'You summarize English learning articles concisely in clear bullet points (3-5 short bullets plus 2-3 key vocabulary words). Do not mention models, providers, or APIs.';

const DEFAULT_PLATFORM_KNOWLEDGE = `About Article Edu:
- Article Edu is a standalone English & IELTS learning mobile app.
- Reading: B1-C1 articles with reading time, word count, A-/A+ text size, inline word/phrase highlighting (yellow, blue, green), progress bar, and AI Summary / Ask AI.
- Media (Audio & Video): Lessons play inside the app with offline subtitles/transcripts; users can tap any subtitle line to jump to that timestamp or ask AI to explain it.
- Speaking Practice: Built-in offline speaking practice for IELTS Part 1-3 with live transcript, word count, and WPM.
- Learn Hub: Grammar, Listening, Vocabulary flashcards, and PDF Library.
- Saved & Offline: Bookmarks, saved articles, and highlights sync to the user's account.
- Security & Devices: View active devices, terminate other sessions, enable app lock, or permanently delete account inside the app via a 3-step check (puzzle, password, confirmation).
- Never mention internal server names, databases, providers, APIs, or model names.`;

function bufToB64(buf) {
  let s = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function b64ToBuf(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function deriveAesKey(env) {
  const seed = String(env.SYNC_SECRET || env.ADMIN_ENC_SECRET || '').trim();
  if (!seed) return null;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ai-key-v1:' + seed));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

async function encryptSecret(env, plain) {
  const key = await deriveAesKey(env);
  if (!key) throw new Error('SYNC_SECRET must be set in Cloudflare to store panel keys safely.');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
  return `v1:${bufToB64(iv)}:${bufToB64(ct)}`;
}

async function decryptSecret(env, enc) {
  if (!enc || !String(enc).startsWith('v1:')) return '';
  const key = await deriveAesKey(env);
  if (!key) return '';
  const parts = String(enc).split(':');
  if (parts.length !== 3) return '';
  const iv = b64ToBuf(parts[1]);
  const ct = b64ToBuf(parts[2]);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return new TextDecoder().decode(pt);
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text || '')));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function getAiCache(env, key) {
  await ensureAiTables(env);
  const row = await env.DB.prepare('SELECT answer, hits FROM ai_cache WHERE cache_key = ? LIMIT 1').bind(key).first().catch(() => null);
  if (!row || !row.answer) return null;
  await env.DB.prepare('UPDATE ai_cache SET hits = hits + 1, updated_at = ? WHERE cache_key = ?').bind(nowIso(), key).run().catch(() => {});
  return String(row.answer);
}

async function setAiCache(env, key, blockType, answer) {
  await ensureAiTables(env);
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO ai_cache (cache_key, block_type, answer, hits, created_at, updated_at)
     VALUES (?, ?, ?, 0, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET answer = excluded.answer, updated_at = excluded.updated_at`
  ).bind(key, String(blockType || ''), String(answer || ''), ts, ts).run().catch(() => {});
}

function maskKey(val) {
  const s = String(val || '').trim();
  if (s.length <= 6) return '••••••';
  return '••••' + s.slice(-4);
}

function discoverEnvAiKeys(env) {
  const keys = [];
  for (const name of Object.keys(env || {})) {
    const lower = name.toLowerCase();
    if (!lower.startsWith('ai_')) continue;
    if (lower.startsWith('ai_model_') || lower.startsWith('ai_models_')) continue;
    const val = typeof env[name] === 'string' ? env[name].trim() : '';
    if (!val) continue;
    const parts = lower.split('_');
    const provider = parts[1] || '';
    if (!AI_PROVIDERS[provider] || provider === 'custom') continue;
    keys.push({ name, provider, source: 'env', masked: maskKey(val), base_url: '', value: val });
  }
  return keys.sort((a, b) => a.provider.localeCompare(b.provider) || a.name.localeCompare(b.name));
}

async function ensureAiTables(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS ai_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS ai_keys (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      base_url TEXT DEFAULT '',
      masked TEXT DEFAULT '',
      enc_value TEXT NOT NULL,
      enabled INTEGER DEFAULT 1,
      created_at TEXT NOT NULL
    )`
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS ai_cache (
      cache_key TEXT PRIMARY KEY,
      block_type TEXT DEFAULT '',
      answer TEXT NOT NULL,
      hits INTEGER DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS ai_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      day TEXT NOT NULL,
      feature TEXT NOT NULL,
      provider TEXT DEFAULT '',
      model TEXT DEFAULT '',
      key_name TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`
  ).run();
}

async function loadAllAiKeys(env, includeValues = true) {
  await ensureAiTables(env);
  const envKeys = discoverEnvAiKeys(env);
  const { results } = await env.DB.prepare(
    'SELECT id, name, provider, base_url, masked, enc_value, enabled, created_at FROM ai_keys ORDER BY created_at DESC'
  ).all().catch(() => ({ results: [] }));
  const dbKeys = [];
  for (const r of (results || [])) {
    let val = '';
    if (includeValues) {
      val = await decryptSecret(env, r.enc_value).catch(() => '');
    }
    dbKeys.push({
      id: r.id,
      name: r.name,
      provider: r.provider,
      source: 'panel',
      base_url: String(r.base_url || ''),
      masked: String(r.masked || '••••'),
      enabled: Number(r.enabled) !== 0,
      value: val,
    });
  }
  return [...dbKeys, ...envKeys];
}

async function loadAiSettings(env) {
  await ensureAiTables(env);
  const row = await env.DB.prepare("SELECT value_json FROM ai_settings WHERE key = 'default' LIMIT 1").first();
  const parsed = row ? JSON.parse(row.value_json) : {};
  return {
    summary_enabled: parsed.summary_enabled !== false,
    cache_enabled: parsed.cache_enabled !== false,
    daily_limit: Math.max(1, Math.min(500, Number(parsed.daily_limit || 20))),
    temperature: Math.max(0, Math.min(1.5, Number(parsed.temperature ?? 0.3))),
    max_tokens: Math.max(64, Math.min(2048, Number(parsed.max_tokens || 320))),
    timeout_sec: Math.max(5, Math.min(60, Number(parsed.timeout_sec || 25))),
    system_prompt: String(parsed.system_prompt || DEFAULT_SYSTEM_PROMPT),
    platform_knowledge: String(parsed.platform_knowledge || DEFAULT_PLATFORM_KNOWLEDGE),
    models: parsed.models && typeof parsed.models === 'object' ? parsed.models : {},
    disabled_keys: Array.isArray(parsed.disabled_keys) ? parsed.disabled_keys.map(String) : [],
    priority: Array.isArray(parsed.priority) && parsed.priority.length ? parsed.priority.map(String) : ['groq', 'gemini', 'openai', 'openrouter', 'together', 'deepseek', 'custom'],
    last_status: String(parsed.last_status || ''),
    last_error: String(parsed.last_error || ''),
    last_used_at: String(parsed.last_used_at || ''),
  };
}

async function saveAiSettings(env, cfg) {
  await ensureAiTables(env);
  const ts = nowIso();
  await env.DB.prepare(
    `INSERT INTO ai_settings (key, value_json, updated_at)
     VALUES ('default', ?, ?)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
  ).bind(JSON.stringify(cfg), ts).run();
  return ts;
}

function resolveModelForProvider(provider, cfg, env) {
  const fromDb = String(cfg?.models?.[provider] || '').trim();
  if (fromDb) return fromDb;
  const fromEnv = String(env[`ai_model_${provider}`] || env[`AI_MODEL_${provider.toUpperCase()}`] || '').trim();
  if (fromEnv) return fromEnv.split(',')[0].trim();
  return AI_PROVIDERS[provider]?.defaultModel || '';
}

function getProviderUrls(keyEntry) {
  const meta = AI_PROVIDERS[keyEntry.provider] || AI_PROVIDERS.custom;
  if (keyEntry.provider === 'custom' && keyEntry.base_url) {
    const b = keyEntry.base_url.replace(/\/+$/, '');
    return {
      chatUrl: b.endsWith('/chat/completions') ? b : `${b}/chat/completions`,
      modelsUrl: b.endsWith('/chat/completions') ? b.replace(/\/chat\/completions$/, '/models') : `${b}/models`,
      type: 'openai',
    };
  }
  return meta;
}

async function callAiProvider(keyEntry, model, promptText, cfg = null) {
  const meta = getProviderUrls(keyEntry);
  if (!meta.chatUrl) throw new Error('Missing API endpoint URL');
  const temp = Number(cfg?.temperature ?? 0.3);
  const maxTok = Number(cfg?.max_tokens || 320);
  const sysPrompt = String(cfg?.system_prompt || DEFAULT_SYSTEM_PROMPT);
  const timeoutMs = Math.max(5, Math.min(60, Number(cfg?.timeout_sec || 25))) * 1000;
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    if (meta.type === 'gemini') {
      const url = `${meta.chatUrl.replace('{model}', encodeURIComponent(model))}?key=${encodeURIComponent(keyEntry.value)}`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ac.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${sysPrompt}\n\n${promptText}` }] }],
          generationConfig: { temperature: temp, maxOutputTokens: maxTok },
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${data?.error?.message || 'request failed'}`);
      const out = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!String(out).trim()) throw new Error('Empty response');
      return String(out).trim();
    }
    const r = await fetch(meta.chatUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${keyEntry.value}`,
      },
      signal: ac.signal,
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: sysPrompt },
          { role: 'user', content: promptText },
        ],
        temperature: temp,
        max_tokens: maxTok,
      }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${data?.error?.message || 'request failed'}`);
    const out = data?.choices?.[0]?.message?.content || '';
    if (!String(out).trim()) throw new Error('Empty response');
    return String(out).trim();
  } finally {
    clearTimeout(timer);
  }
}

function buildHiddenAiAdminHtml() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="robots" content="noindex,nofollow"/>
<title>AI Control Center</title>
<style>
  :root{--bg:#0b1120;--card:#111827;--card2:#0f172a;--border:#1f2937;--fg:#f3f4f6;--muted:#9ca3af;--acc:#3b82f6;--ok:#10b981;--err:#ef4444;}
  *{box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif}
  body{margin:0;background:var(--bg);color:var(--fg);padding:14px}
  .wrap{max-width:740px;margin:0 auto;padding-bottom:36px}
  .card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:16px;margin-bottom:12px}
  h1{font-size:19px;margin:0 0 4px} h2{font-size:15px;margin:0 0 10px}
  p,.muted{color:var(--muted);font-size:12.5px;margin:0}
  input,select,textarea{width:100%;padding:9px 11px;border-radius:10px;border:1px solid var(--border);background:var(--card2);color:var(--fg);font-size:13.5px;margin-top:5px}
  textarea{min-height:84px;resize:vertical}
  button{background:var(--acc);color:#fff;border:0;border-radius:10px;padding:9px 13px;font-weight:600;cursor:pointer;font-size:12.5px}
  button.sec{background:#1f2937;color:var(--fg)} button.danger{background:var(--err)} button.sm{padding:6px 10px;font-size:12px}
  button:disabled{opacity:.5;cursor:not-allowed}
  .row{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  @media(max-width:520px){.grid2{grid-template-columns:1fr}}
  .grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
  @media(max-width:520px){.grid3{grid-template-columns:1fr}}
  .key-item{border:1px solid var(--border);background:var(--card2);border-radius:12px;padding:10px 12px;margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
  .badge{font-size:10.5px;padding:2px 7px;border-radius:99px;background:#1e3a8a;color:#bfdbfe;text-transform:uppercase;font-weight:700}
  .badge.env{background:#064e3b;color:#a7f3d0}
  .prio-item{display:flex;align-items:center;justify-content:space-between;background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:7px 10px;margin-top:6px}
  .msg{font-size:12.5px;margin-top:8px} .ok{color:var(--ok)} .bad{color:var(--err)}
  .hidden{display:none}
  .stat-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
  .stat{background:var(--card2);border:1px solid var(--border);border-radius:12px;padding:10px}
  .stat b{display:block;font-size:18px;margin-top:2px}
  pre{white-space:pre-wrap;background:var(--card2);border:1px solid var(--border);border-radius:12px;padding:12px;font-size:12.5px;margin:8px 0 0;color:#e5e7eb}
</style>
</head>
<body>
<div class="wrap">
  <div id="loginBox" class="card">
    <h1>Admin Access</h1>
    <p>Sign in with your administrator account to manage API keys, models, and limits.</p>
    <input id="loginId" placeholder="Email or @username" autocomplete="username"/>
    <input id="loginPw" type="password" placeholder="Password" autocomplete="current-password"/>
    <div class="row" style="margin-top:12px">
      <button id="loginBtn">Sign In</button>
    </div>
    <div id="loginMsg" class="msg bad"></div>
  </div>

  <div id="panelBox" class="hidden">
    <div class="card">
      <div class="row">
        <div>
          <h1>AI Control Center</h1>
          <p id="statusLine">Ready</p>
        </div>
        <div class="row">
          <button id="refreshBtn" class="sec sm">Refresh</button>
          <button id="exitBtn" class="danger sm">Exit</button>
        </div>
      </div>
      <div class="stat-strip">
        <div class="stat"><span class="muted">Today</span><b id="stToday">0</b></div>
        <div class="stat"><span class="muted">Total</span><b id="stTotal">0</b></div>
        <div class="stat"><span class="muted">Active Keys</span><b id="stKeys">0</b></div>
      </div>
      <div id="lastErrBox" class="hidden" style="margin-top:10px">
        <div class="row">
          <span class="msg bad" id="lastErrText" style="margin:0"></span>
          <button id="clearErrBtn" class="sec sm">Clear Error</button>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>Add API Key (encrypted)</h2>
      <div class="grid2">
        <div>
          <label class="muted">Provider</label>
          <select id="newKeyProv">
            <option value="groq">groq</option>
            <option value="gemini">gemini</option>
            <option value="openai">openai</option>
            <option value="openrouter">openrouter</option>
            <option value="together">together</option>
            <option value="deepseek">deepseek</option>
            <option value="custom">custom (OpenAI-compatible)</option>
          </select>
        </div>
        <div>
          <label class="muted">Label / Name</label>
          <input id="newKeyName" placeholder="e.g. groq_backup_1"/>
        </div>
      </div>
      <div id="customUrlWrap" class="hidden" style="margin-top:6px">
        <label class="muted">Base URL (e.g. https://api.example.com/v1)</label>
        <input id="newKeyUrl" placeholder="https://api.example.com/v1"/>
      </div>
      <div style="margin-top:6px">
        <label class="muted">API Key Value (stored encrypted, never shown again)</label>
        <input id="newKeyVal" type="password" placeholder="gsk_... / AIza... / sk-..."/>
      </div>
      <div class="row" style="margin-top:10px">
        <button id="addKeyBtn">Add Key</button>
        <span id="addKeyMsg" class="msg"></span>
      </div>
    </div>

    <div class="card">
      <h2>API Keys Pool</h2>
      <p class="muted">Panel keys are encrypted in D1; ENV keys come from Cloudflare Worker Secrets.</p>
      <div id="keysBox"></div>
    </div>

    <div class="card">
      <h2>Models &amp; Live Discovery</h2>
      <div id="modelsBox"></div>
    </div>

    <div class="card">
      <h2>Fallback Priority Order</h2>
      <p class="muted">If the top provider hits rate limit or errors, the next one runs automatically.</p>
      <div id="prioBox"></div>
    </div>

    <div class="card">
      <h2>Generation &amp; Limits</h2>
      <label class="row" style="margin-bottom:10px">
        <span>AI Summary enabled</span>
        <input id="sumEnabled" type="checkbox" style="width:auto;margin:0"/>
      </label>
      <label class="row" style="margin-bottom:10px">
        <span>Smart Summary Cache enabled (saves tokens)</span>
        <input id="cacheEnabled" type="checkbox" style="width:auto;margin:0"/>
      </label>
      <div class="row" style="margin-bottom:10px">
        <span class="muted" id="cacheStatLine">Cache: 0 items · 0 hits saved</span>
        <button id="clearCacheBtn" class="sec sm">Clear Cache</button>
      </div>
      <div class="grid3">
        <div>
          <label class="muted">Daily Limit / User</label>
          <input id="dailyLimit" type="number" min="1" max="500"/>
        </div>
        <div>
          <label class="muted">Temperature (0–1.5)</label>
          <input id="tempInput" type="number" step="0.05" min="0" max="1.5"/>
        </div>
        <div>
          <label class="muted">Max Tokens</label>
          <input id="maxTokInput" type="number" min="64" max="2048"/>
        </div>
      </div>
      <div style="margin-top:8px">
        <label class="muted">Request Timeout (seconds)</label>
        <input id="timeoutInput" type="number" min="5" max="60"/>
      </div>
      <div style="margin-top:8px">
        <label class="muted">System Prompt (AI Summary instructions)</label>
        <textarea id="sysPromptInput"></textarea>
      </div>
      <div style="margin-top:8px">
        <label class="muted">Platform Knowledge (what AI knows about Article Edu)</label>
        <textarea id="knowledgeInput" style="min-height:110px"></textarea>
      </div>
      <div class="row" style="margin-top:12px">
        <button id="saveBtn">Save All Settings</button>
        <span id="saveMsg" class="msg"></span>
      </div>
    </div>

    <div class="card">
      <h2>AI Content Studio (Draft &amp; Publish)</h2>
      <div class="grid2">
        <div>
          <label class="muted">Section</label>
          <select id="genType">
            <option value="articles">Reading Article</option>
            <option value="grammar">Grammar Lesson</option>
            <option value="listening">Listening Script</option>
          </select>
        </div>
        <div>
          <label class="muted">CEFR Level</label>
          <select id="genLevel">
            <option>A2</option><option>B1</option><option selected>B2</option><option>C1</option><option>C2</option>
          </select>
        </div>
      </div>
      <div style="margin-top:6px">
        <label class="muted">Topic</label>
        <input id="genTopic" placeholder="e.g. How sleep improves memory"/>
      </div>
      <div style="margin-top:6px">
        <label class="muted">Extra instructions (optional)</label>
        <input id="genNotes" placeholder="e.g. Include academic vocabulary"/>
      </div>
      <div class="row" style="margin-top:10px">
        <button id="genBtn">Generate Draft</button>
        <span id="genMsg" class="msg"></span>
      </div>
      <div id="draftBox" class="hidden" style="margin-top:12px">
        <label class="muted">Title</label>
        <input id="drTitle"/>
        <label class="muted" style="display:block;margin-top:6px">Excerpt</label>
        <input id="drExcerpt"/>
        <label class="muted" style="display:block;margin-top:6px">Body</label>
        <textarea id="drBody" style="min-height:150px"></textarea>
        <div class="row" style="margin-top:8px">
          <button id="pubBtn">Publish to App</button>
          <span id="pubMsg" class="msg"></span>
        </div>
      </div>
    </div>

    <div class="card">
      <h2>Live Summary Test</h2>
      <p class="muted">Test exactly what users see in the app when double-tapping AI Summary.</p>
      <textarea id="testSample">Regular reading builds vocabulary naturally because you see words inside real context instead of isolated lists. Spending fifteen minutes daily on articles matched to your level improves speed, grammar intuition, and confidence for exams.</textarea>
      <div class="row" style="margin-top:8px">
        <button id="runTestBtn" class="sec">Run Test Summary</button>
        <span id="testMeta" class="muted"></span>
      </div>
      <pre id="testOut" class="hidden"></pre>
    </div>
  </div>
</div>
<script>
let ADM_TOKEN = '';
let STATE = null;

function esc(s){return String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

document.getElementById('loginBtn').addEventListener('click', doLogin);
document.getElementById('exitBtn').addEventListener('click', doExit);
document.getElementById('refreshBtn').addEventListener('click', loadSettings);
document.getElementById('saveBtn').addEventListener('click', saveSettings);
document.getElementById('addKeyBtn').addEventListener('click', addPanelKey);
document.getElementById('clearErrBtn').addEventListener('click', clearLastError);
document.getElementById('runTestBtn').addEventListener('click', runTestSummary);
document.getElementById('clearCacheBtn').addEventListener('click', clearAiCache);
document.getElementById('genBtn').addEventListener('click', generateDraft);
document.getElementById('pubBtn').addEventListener('click', publishDraft);
document.getElementById('newKeyProv').addEventListener('change', ()=>{
  const isCustom = document.getElementById('newKeyProv').value === 'custom';
  document.getElementById('customUrlWrap').classList.toggle('hidden', !isCustom);
});

async function doLogin(){
  const btn=document.getElementById('loginBtn');
  const msg=document.getElementById('loginMsg');
  msg.textContent=''; btn.disabled=true;
  try{
    const id=document.getElementById('loginId').value.trim();
    const pw=document.getElementById('loginPw').value;
    const r1=await fetch('/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:id,username:id,password:pw})});
    const d1=await r1.json();
    if(!r1.ok||!d1.token) throw new Error(d1.error||'Login failed');
    const r2=await fetch('/v1/admin/session',{method:'POST',headers:{'Authorization':'Bearer '+d1.token}});
    const d2=await r2.json();
    if(!r2.ok||!d2.admin_token) throw new Error(d2.error||'Admin access denied');
    ADM_TOKEN=d2.admin_token;
    document.getElementById('loginBox').classList.add('hidden');
    document.getElementById('panelBox').classList.remove('hidden');
    await loadSettings();
  }catch(e){msg.textContent=e.message;}finally{btn.disabled=false;}
}

async function doExit(){
  if(ADM_TOKEN){await fetch('/v1/admin/exit',{method:'POST',headers:{'X-Admin-Token':ADM_TOKEN}}).catch(()=>{});}
  ADM_TOKEN=''; STATE=null;
  document.getElementById('panelBox').classList.add('hidden');
  document.getElementById('loginBox').classList.remove('hidden');
  document.getElementById('loginPw').value='';
}

async function loadSettings(){
  const r=await fetch('/v1/admin/ai/settings',{headers:{'X-Admin-Token':ADM_TOKEN}});
  const d=await r.json();
  if(!r.ok){document.getElementById('saveMsg').textContent=d.error||'Load failed';return;}
  STATE=d;
  document.getElementById('stToday').textContent=String(d.today_count||0);
  document.getElementById('stTotal').textContent=String(d.total_count||0);
  const activeCount=(d.keys||[]).filter(k=>!((d.disabled_keys||[]).includes(k.name)) && k.enabled!==false).length;
  document.getElementById('stKeys').textContent=String(activeCount);
  document.getElementById('statusLine').textContent=d.last_status?('Last used: '+d.last_status):'No requests yet';
  const errBox=document.getElementById('lastErrBox');
  if(d.last_error){
    errBox.classList.remove('hidden');
    document.getElementById('lastErrText').textContent='Last error: '+d.last_error;
  }else{
    errBox.classList.add('hidden');
  }
  document.getElementById('sumEnabled').checked=!!d.summary_enabled;
  document.getElementById('cacheEnabled').checked=d.cache_enabled!==false;
  document.getElementById('cacheStatLine').textContent='Cache: '+(d.cache_items||0)+' items · '+(d.cache_hits||0)+' hits saved';
  document.getElementById('dailyLimit').value=d.daily_limit||20;
  document.getElementById('tempInput').value=d.temperature??0.3;
  document.getElementById('maxTokInput').value=d.max_tokens||320;
  document.getElementById('timeoutInput').value=d.timeout_sec||25;
  document.getElementById('sysPromptInput').value=d.system_prompt||'';
  document.getElementById('knowledgeInput').value=d.platform_knowledge||'';
  renderKeys();
  renderModels();
  renderPriority();
}

function renderKeys(){
  const box=document.getElementById('keysBox');
  if(!STATE.keys||!STATE.keys.length){
    box.innerHTML='<p class="muted" style="margin-top:8px">No API keys yet. Add one above or in Cloudflare Secrets.</p>';
    return;
  }
  box.innerHTML=STATE.keys.map(k=>{
    const off=STATE.disabled_keys.includes(k.name)||k.enabled===false;
    const srcBadge=k.source==='env'?'<span class="badge env">ENV</span>':'<span class="badge">PANEL</span>';
    const delBtn=k.source==='panel'?'<button class="danger sm" data-del-key="'+esc(k.id)+'">Delete</button>':'';
    return '<div class="key-item"><div><strong>'+esc(k.name)+'</strong> '+srcBadge+' <span class="badge">'+esc(k.provider)+'</span> <span class="muted">'+esc(k.masked||'')+'</span></div><div class="row"><label class="muted"><input type="checkbox" data-toggle-key="'+esc(k.name)+'" '+(off?'':'checked')+' style="width:auto;margin:0 4px 0 0"/>Active</label><button class="sec sm" data-test-key="'+esc(k.name)+'" data-test-prov="'+esc(k.provider)+'">Test</button>'+delBtn+'</div></div>';
  }).join('');
  box.querySelectorAll('[data-toggle-key]').forEach(el=>{
    el.addEventListener('change',()=>toggleKey(el.getAttribute('data-toggle-key'),el.checked));
  });
  box.querySelectorAll('[data-test-key]').forEach(btn=>{
    btn.addEventListener('click',()=>testKey(btn.getAttribute('data-test-key'),btn.getAttribute('data-test-prov')));
  });
  box.querySelectorAll('[data-del-key]').forEach(btn=>{
    btn.addEventListener('click',()=>deletePanelKey(btn.getAttribute('data-del-key')));
  });
}

function renderModels(){
  const box=document.getElementById('modelsBox');
  const providers=[...new Set(['groq','gemini','openai','openrouter','together','deepseek',...(STATE.keys||[]).map(k=>k.provider)])];
  box.innerHTML=providers.map(p=>{
    const val=(STATE.models&&STATE.models[p])||(STATE.resolved_models&&STATE.resolved_models[p])||'';
    return '<div style="margin-bottom:10px"><div class="row"><span class="badge">'+esc(p)+'</span><button class="sec sm" data-load-models="'+esc(p)+'">Load Live Models</button></div><input id="mod_'+esc(p)+'" list="list_'+esc(p)+'" value="'+esc(val)+'" placeholder="Model ID"/><datalist id="list_'+esc(p)+'"></datalist></div>';
  }).join('');
  box.querySelectorAll('[data-load-models]').forEach(btn=>{
    btn.addEventListener('click',()=>loadLiveModels(btn.getAttribute('data-load-models')));
  });
}

function renderPriority(){
  const box=document.getElementById('prioBox');
  const list=STATE.priority||['groq','gemini','openai','openrouter','together','deepseek','custom'];
  box.innerHTML=list.map((p,idx)=>{
    return '<div class="prio-item"><div><strong>'+(idx+1)+'.</strong> <span class="badge">'+esc(p)+'</span></div><div class="row"><button class="sec sm" data-prio-up="'+idx+'" '+(idx===0?'disabled':'')+'>Up</button><button class="sec sm" data-prio-dn="'+idx+'" '+(idx===list.length-1?'disabled':'')+'>Down</button></div></div>';
  }).join('');
  box.querySelectorAll('[data-prio-up]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const i=Number(btn.getAttribute('data-prio-up'));
      if(i>0){const t=list[i-1];list[i-1]=list[i];list[i]=t;STATE.priority=list;renderPriority();}
    });
  });
  box.querySelectorAll('[data-prio-dn]').forEach(btn=>{
    btn.addEventListener('click',()=>{
      const i=Number(btn.getAttribute('data-prio-dn'));
      if(i<list.length-1){const t=list[i+1];list[i+1]=list[i];list[i]=t;STATE.priority=list;renderPriority();}
    });
  });
}

function toggleKey(name,on){
  const set=new Set(STATE.disabled_keys||[]);
  if(on) set.delete(name); else set.add(name);
  STATE.disabled_keys=[...set];
}

async function addPanelKey(){
  const msg=document.getElementById('addKeyMsg');
  msg.className='msg muted'; msg.textContent='Saving encrypted key...';
  const payload={
    provider:document.getElementById('newKeyProv').value,
    name:document.getElementById('newKeyName').value.trim(),
    base_url:document.getElementById('newKeyUrl').value.trim(),
    value:document.getElementById('newKeyVal').value.trim(),
  };
  const r=await fetch('/v1/admin/ai/keys',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':ADM_TOKEN},body:JSON.stringify(payload)});
  const d=await r.json();
  if(r.ok){
    msg.className='msg ok'; msg.textContent='Added '+d.name+' ('+d.masked+')';
    document.getElementById('newKeyVal').value='';
    document.getElementById('newKeyName').value='';
    await loadSettings();
  }else{
    msg.className='msg bad'; msg.textContent=d.error||'Could not add key';
  }
}

async function deletePanelKey(id){
  if(!confirm('Delete this API key?')) return;
  const r=await fetch('/v1/admin/ai/keys/'+encodeURIComponent(id),{method:'DELETE',headers:{'X-Admin-Token':ADM_TOKEN}});
  if(r.ok) await loadSettings();
}

async function loadLiveModels(p){
  const msg=document.getElementById('saveMsg');
  const r=await fetch('/v1/admin/ai/models?provider='+encodeURIComponent(p),{headers:{'X-Admin-Token':ADM_TOKEN}});
  const d=await r.json();
  const dl=document.getElementById('list_'+p);
  if(r.ok&&Array.isArray(d.models)&&dl){
    dl.innerHTML=d.models.map(m=>'<option value="'+esc(m)+'"></option>').join('');
    msg.className='msg ok'; msg.textContent=d.models.length+' models loaded for '+p;
  }else{
    msg.className='msg bad'; msg.textContent=d.error||'Could not load models';
  }
}

async function testKey(name,provider){
  const msg=document.getElementById('saveMsg');
  const model=(document.getElementById('mod_'+provider)||{}).value||'';
  msg.className='msg muted'; msg.textContent='Testing '+name+'...';
  const r=await fetch('/v1/admin/ai/test',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':ADM_TOKEN},body:JSON.stringify({key_name:name,model})});
  const d=await r.json();
  if(r.ok&&d.ok){msg.className='msg ok';msg.textContent=name+' OK ('+d.latency_ms+' ms) · '+d.model;}
  else{msg.className='msg bad';msg.textContent=name+' error: '+(d.error||'failed');}
}

async function clearLastError(){
  await fetch('/v1/admin/ai/settings',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':ADM_TOKEN},body:JSON.stringify({clear_error:true})});
  await loadSettings();
}

async function runTestSummary(){
  const out=document.getElementById('testOut');
  const meta=document.getElementById('testMeta');
  out.classList.remove('hidden'); out.textContent='Running...'; meta.textContent='';
  const t0=Date.now();
  const r=await fetch('/v1/ai/summarize',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'Reading Habit',body:document.getElementById('testSample').value})});
  const d=await r.json();
  meta.textContent=(Date.now()-t0)+' ms';
  out.textContent=r.ok&&d.summary?d.summary:('Error: '+(d.error||'failed'));
}

async function saveSettings(){
  const models={};
  ['groq','gemini','openai','openrouter','together','deepseek','custom'].forEach(p=>{
    const el=document.getElementById('mod_'+p);
    if(el&&el.value.trim()) models[p]=el.value.trim();
  });
  const payload={
    summary_enabled:document.getElementById('sumEnabled').checked,
    cache_enabled:document.getElementById('cacheEnabled').checked,
    daily_limit:Number(document.getElementById('dailyLimit').value)||20,
    temperature:Number(document.getElementById('tempInput').value),
    max_tokens:Number(document.getElementById('maxTokInput').value)||320,
    timeout_sec:Number(document.getElementById('timeoutInput').value)||25,
    system_prompt:document.getElementById('sysPromptInput').value.trim(),
    platform_knowledge:document.getElementById('knowledgeInput').value.trim(),
    models,
    priority:STATE.priority,
    disabled_keys:STATE.disabled_keys||[],
  };
  const msg=document.getElementById('saveMsg');
  const r=await fetch('/v1/admin/ai/settings',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':ADM_TOKEN},body:JSON.stringify(payload)});
  const d=await r.json();
  if(r.ok){msg.className='msg ok';msg.textContent='All settings saved!';await loadSettings();}
  else{msg.className='msg bad';msg.textContent=d.error||'Save failed';}
}

let CURRENT_DRAFT = null;
let CURRENT_COL = 'articles';

async function clearAiCache(){
  const r=await fetch('/v1/admin/ai/cache/clear',{method:'POST',headers:{'X-Admin-Token':ADM_TOKEN}});
  if(r.ok){document.getElementById('saveMsg').textContent='Cache cleared!';await loadSettings();}
}

async function generateDraft(){
  const btn=document.getElementById('genBtn');
  const msg=document.getElementById('genMsg');
  msg.className='msg muted'; msg.textContent='Generating...'; btn.disabled=true;
  try{
    const r=await fetch('/v1/admin/ai/generate',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':ADM_TOKEN},body:JSON.stringify({type:document.getElementById('genType').value,level:document.getElementById('genLevel').value,topic:document.getElementById('genTopic').value.trim(),notes:document.getElementById('genNotes').value.trim()})});
    const d=await r.json();
    if(!r.ok||!d.draft) throw new Error(d.error||'Failed');
    CURRENT_DRAFT=d.draft; CURRENT_COL=d.collection||'articles';
    document.getElementById('drTitle').value=d.draft.title||'';
    document.getElementById('drExcerpt').value=d.draft.excerpt||'';
    document.getElementById('drBody').value=d.draft.body||'';
    document.getElementById('draftBox').classList.remove('hidden');
    msg.className='msg ok'; msg.textContent='Draft ready!';
  }catch(e){msg.className='msg bad';msg.textContent=e.message;}finally{btn.disabled=false;}
}

async function publishDraft(){
  const msg=document.getElementById('pubMsg');
  if(!CURRENT_DRAFT) return;
  CURRENT_DRAFT.title=document.getElementById('drTitle').value.trim();
  CURRENT_DRAFT.excerpt=document.getElementById('drExcerpt').value.trim();
  CURRENT_DRAFT.body=document.getElementById('drBody').value.trim();
  const r=await fetch('/v1/admin/ai/publish',{method:'POST',headers:{'Content-Type':'application/json','X-Admin-Token':ADM_TOKEN},body:JSON.stringify({collection:CURRENT_COL,draft:CURRENT_DRAFT})});
  const d=await r.json();
  if(r.ok){msg.className='msg ok';msg.textContent='Published ('+d.collection+'/'+d.id+')!';}
  else{msg.className='msg bad';msg.textContent=d.error||'Publish failed';}
}
</script>
</body>
</html>`;
}



let _seedChecked = false;
let _seedV2Checked = false;
async function ensureSeedListeningSpeaking(env) {
  if (_seedV2Checked || !env?.DB) return;
  try {
    const flag = await env.DB.prepare(
      "SELECT value_json FROM app_config WHERE key = 'seed_content_v2'"
    ).first();
    if (flag) {
      _seedV2Checked = true;
      return;
    }
    const ts = nowIso();
    const stmts = [];
    for (const l of SEED_LISTENING) {
      stmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO content_items (collection, item_id, slug, payload_json, updated_at)
           VALUES ('listening', ?, ?, ?, ?)`
        ).bind(l.id, l.id, JSON.stringify({ ...l, created_at: ts }), ts)
      );
    }
    for (const s of SEED_SPEAKING) {
      stmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO content_items (collection, item_id, slug, payload_json, updated_at)
           VALUES ('speaking', ?, ?, ?, ?)`
        ).bind(s.id, s.id, JSON.stringify({ ...s, created_at: ts }), ts)
      );
    }
    stmts.push(
      env.DB.prepare(
        `INSERT OR REPLACE INTO app_config (key, value_json, updated_at)
         VALUES ('seed_content_v2', ?, ?)`
      ).bind(JSON.stringify({ listening: SEED_LISTENING.length, speaking: SEED_SPEAKING.length, at: ts }), ts)
    );
    await env.DB.batch(stmts);
    _seedV2Checked = true;
  } catch (err) {
    console.warn('seed_v2 error:', err);
  }
}

async function ensureSeedContent(env) {
  if (_seedChecked || !env?.DB) return;
  try {
    const flag = await env.DB.prepare(
      "SELECT value_json FROM app_config WHERE key = 'seed_content_v1'"
    ).first();
    if (flag) {
      _seedChecked = true;
      return;
    }
    const ts = nowIso();
    const stmts = [];
    for (const a of SEED_ARTICLES) {
      stmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO content_items (collection, item_id, slug, payload_json, updated_at)
           VALUES ('articles', ?, ?, ?, ?)`
        ).bind(a.id, a.slug, JSON.stringify({ ...a, created_at: ts }), ts)
      );
    }
    for (const g of SEED_GRAMMAR) {
      stmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO content_items (collection, item_id, slug, payload_json, updated_at)
           VALUES ('grammar', ?, ?, ?, ?)`
        ).bind(g.id, g.id, JSON.stringify({ ...g, created_at: ts }), ts)
      );
    }
    stmts.push(
      env.DB.prepare(
        `INSERT OR REPLACE INTO app_config (key, value_json, updated_at)
         VALUES ('seed_content_v1', ?, ?)`
      ).bind(JSON.stringify({ articles: SEED_ARTICLES.length, grammar: SEED_GRAMMAR.length, at: ts }), ts)
    );
    await env.DB.batch(stmts);
    _seedChecked = true;
  } catch {
    // Non-fatal: skip if DB table isn't initialized yet
  }
}

export default {
  async fetch(request, env) {
    const reqOrigin = request.headers.get('Origin') || '';
    _activeOrigin = ALLOWED_ORIGINS.has(reqOrigin) ? reqOrigin : 'https://eduapi.uzarticle.online';
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: { ...CORS_HEADERS, 'Access-Control-Allow-Origin': _activeOrigin, 'Vary': 'Origin' } });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      // ── Hidden AI Control Center Page (path controlled by ADMIN_PANEL_PATH) ─
      const hiddenPath = String(env.ADMIN_PANEL_PATH || '').trim().replace(/\/+$/, '');
      if (hiddenPath && path === hiddenPath && request.method === 'GET') {
        return new Response(buildHiddenAiAdminHtml(), {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Robots-Tag': 'noindex, nofollow',
          },
        });
      }

      // ── Admin AI Settings & Encrypted Key Endpoints (X-Admin-Token required) ─
      if (path === '/v1/admin/ai/settings' && request.method === 'GET') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const cfg = await loadAiSettings(env);
        const keys = await loadAllAiKeys(env, false);
        const resolved = {};
        for (const p of Object.keys(AI_PROVIDERS)) resolved[p] = resolveModelForProvider(p, cfg, env);
        const day = nowIso().slice(0, 10);
        const todayRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM ai_usage WHERE day = ?').bind(day).first().catch(() => ({ cnt: 0 }));
        const totalRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM ai_usage').first().catch(() => ({ cnt: 0 }));
        const cacheRow = await env.DB.prepare('SELECT COUNT(*) AS items, COALESCE(SUM(hits), 0) AS hits FROM ai_cache').first().catch(() => ({ items: 0, hits: 0 }));
        return json({
          ok: true,
          ...cfg,
          resolved_models: resolved,
          today_count: Number(todayRow?.cnt || 0),
          total_count: Number(totalRow?.cnt || 0),
          cache_items: Number(cacheRow?.items || 0),
          cache_hits: Number(cacheRow?.hits || 0),
          keys: keys.map((k) => ({ id: k.id || '', name: k.name, provider: k.provider, source: k.source, masked: k.masked, enabled: k.enabled !== false, base_url: k.base_url || '' })),
        });
      }

      if (path === '/v1/admin/ai/settings' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') return json({ ok: false, error: 'Invalid payload' }, 400);
        const prev = await loadAiSettings(env);
        if (body.clear_error) {
          const updated_at = await saveAiSettings(env, { ...prev, last_error: '' });
          return json({ ok: true, updated_at });
        }
        const next = {
          ...prev,
          summary_enabled: body.summary_enabled !== undefined ? Boolean(body.summary_enabled) : prev.summary_enabled,
          cache_enabled: body.cache_enabled !== undefined ? Boolean(body.cache_enabled) : prev.cache_enabled,
          daily_limit: body.daily_limit !== undefined ? Math.max(1, Math.min(500, Number(body.daily_limit) || 20)) : prev.daily_limit,
          temperature: body.temperature !== undefined && !Number.isNaN(Number(body.temperature)) ? Math.max(0, Math.min(1.5, Number(body.temperature))) : prev.temperature,
          max_tokens: body.max_tokens !== undefined ? Math.max(64, Math.min(2048, Number(body.max_tokens) || 320)) : prev.max_tokens,
          timeout_sec: body.timeout_sec !== undefined ? Math.max(5, Math.min(60, Number(body.timeout_sec) || 25)) : prev.timeout_sec,
          system_prompt: body.system_prompt ? String(body.system_prompt).slice(0, 1200) : prev.system_prompt,
          platform_knowledge: body.platform_knowledge !== undefined ? String(body.platform_knowledge).slice(0, 4000) : prev.platform_knowledge,
          models: body.models && typeof body.models === 'object' ? body.models : prev.models,
          priority: Array.isArray(body.priority) && body.priority.length ? body.priority.map(String) : prev.priority,
          disabled_keys: Array.isArray(body.disabled_keys) ? body.disabled_keys.map(String) : prev.disabled_keys,
        };
        const updated_at = await saveAiSettings(env, next);
        return json({ ok: true, updated_at });
      }

      if (path === '/v1/admin/ai/keys' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const body = await request.json().catch(() => ({}));
        const provider = String(body?.provider || '').trim().toLowerCase();
        const rawVal = String(body?.value || '').trim();
        const baseUrl = String(body?.base_url || '').trim();
        if (!AI_PROVIDERS[provider]) return json({ ok: false, error: 'Unsupported provider' }, 400);
        if (!rawVal || rawVal.length < 8) return json({ ok: false, error: 'Invalid API key value' }, 400);
        if (provider === 'custom' && !baseUrl.startsWith('http')) return json({ ok: false, error: 'Custom provider requires a valid Base URL' }, 400);
        const name = String(body?.name || `ai_${provider}_${randomHex(3)}`).trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
        const enc = await encryptSecret(env, rawVal);
        const id = `aik_${randomHex(6)}`;
        const masked = maskKey(rawVal);
        await ensureAiTables(env);
        await env.DB.prepare(
          'INSERT INTO ai_keys (id, name, provider, base_url, masked, enc_value, enabled, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
        ).bind(id, name, provider, baseUrl, masked, enc, nowIso()).run();
        return json({ ok: true, id, name, provider, masked });
      }

      const aiKeyDelMatch = path.match(/^\/v1\/admin\/ai\/keys\/([^/]+)$/);
      if (aiKeyDelMatch && request.method === 'DELETE') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const id = decodeURIComponent(aiKeyDelMatch[1]);
        await ensureAiTables(env);
        await env.DB.prepare('DELETE FROM ai_keys WHERE id = ?').bind(id).run();
        return json({ ok: true, deleted: true });
      }

      if (path === '/v1/admin/ai/cache/clear' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        await ensureAiTables(env);
        await env.DB.prepare('DELETE FROM ai_cache').run();
        return json({ ok: true, cleared: true });
      }

      if (path === '/v1/admin/ai/generate' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const body = await request.json().catch(() => ({}));
        const contentType = String(body?.type || 'articles').trim().toLowerCase();
        const level = String(body?.level || 'B2').trim().toUpperCase();
        const topic = String(body?.topic || '').trim().slice(0, 200);
        const extra = String(body?.notes || '').trim().slice(0, 500);
        if (!topic) return json({ ok: false, error: 'Topic is required' }, 400);
        const validCols = new Set(['articles', 'grammar', 'listening']);
        const collection = validCols.has(contentType) ? contentType : 'articles';
        const cfg = await loadAiSettings(env);
        const allKeys = await loadAllAiKeys(env, true);
        const activeKeys = allKeys.filter((k) => k.value && k.enabled !== false && !cfg.disabled_keys.includes(k.name));
        if (!activeKeys.length) return json({ ok: false, error: 'No active AI keys configured' }, 503);
        const ordered = [...activeKeys].sort((a, b) => {
          const ia = cfg.priority.indexOf(a.provider);
          const ib = cfg.priority.indexOf(b.provider);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        const prompt = collection === 'articles'
          ? `Write a ${level}-level English learning article about "${topic}". ${extra}\nRespond with STRICT JSON only: {"title":"...","slug":"kebab-case","level":"${level}","category":"Reading","excerpt":"1-2 sentences","body":"3-5 well-structured paragraphs separated by blank lines"}`
          : collection === 'grammar'
          ? `Create a ${level}-level English grammar lesson about "${topic}". ${extra}\nRespond with STRICT JSON only: {"title":"...","slug":"kebab-case","level":"${level}","category":"Grammar","excerpt":"1 sentence rule summary","body":"Clear explanation, 4-5 examples, and 3 quick practice questions with answers"}`
          : `Create a ${level}-level English listening script about "${topic}". ${extra}\nRespond with STRICT JSON only: {"title":"...","slug":"kebab-case","level":"${level}","category":"Listening","excerpt":"1 sentence overview","body":"Dialogue/script + 3 comprehension questions with answers"}`;
        const genCfg = { ...cfg, max_tokens: Math.max(800, Number(cfg.max_tokens || 320)), temperature: 0.5, system_prompt: 'You create high-quality CEFR-calibrated English learning content. Output ONLY valid JSON with no markdown fences.' };
        let lastErr = '';
        for (const k of ordered) {
          const model = resolveModelForProvider(k.provider, cfg, env);
          if (!model) continue;
          try {
            const raw = await callAiProvider(k, model, prompt, genCfg);
            const cleaned = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/, '').trim();
            const m = cleaned.match(/\{[\s\S]*\}/);
            const parsed = JSON.parse(m ? m[0] : cleaned);
            const slug = String(parsed.slug || topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/^-|-$/g, '').slice(0, 64);
            return json({
              ok: true,
              collection,
              draft: {
                id: `${collection.slice(0, 3)}_${Date.now()}`,
                title: String(parsed.title || topic),
                slug: slug || `item-${Date.now()}`,
                level: String(parsed.level || level),
                category: String(parsed.category || collection),
                excerpt: String(parsed.excerpt || ''),
                body: String(parsed.body || ''),
                created_at: nowIso().slice(0, 10),
              },
            });
          } catch (err) {
            lastErr = `${k.name}: ${String(err?.message || err)}`;
          }
        }
        return json({ ok: false, error: lastErr || 'Generation failed' }, 502);
      }

      if (path === '/v1/admin/ai/publish' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const body = await request.json().catch(() => ({}));
        const col = String(body?.collection || 'articles').trim().toLowerCase();
        const item = body?.draft;
        if (!COLLECTIONS.has(col) || !item || !String(item.title || '').trim() || !String(item.body || '').trim()) {
          return json({ ok: false, error: 'Invalid draft payload' }, 400);
        }
        const itemId = String(item.id || `${col.slice(0, 3)}_${Date.now()}`).trim();
        const slug = String(item.slug || itemId).trim();
        const payload = { ...item, id: itemId, slug, created_at: item.created_at || nowIso().slice(0, 10) };
        await env.DB.prepare(
          `INSERT INTO content_items (collection, item_id, slug, payload_json, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(collection, item_id) DO UPDATE SET
             slug = excluded.slug, payload_json = excluded.payload_json, updated_at = excluded.updated_at`
        ).bind(col, itemId, slug, JSON.stringify(payload), nowIso()).run();
        return json({ ok: true, collection: col, id: itemId, slug });
      }

      if (path === '/v1/admin/ai/models' && request.method === 'GET') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const provider = String(url.searchParams.get('provider') || '').trim().toLowerCase();
        if (!AI_PROVIDERS[provider]) return json({ ok: false, error: 'Unknown provider' }, 400);
        const keys = await loadAllAiKeys(env, true);
        const keyEntry = keys.find((k) => k.provider === provider && k.value);
        if (!keyEntry) return json({ ok: false, error: 'No key found for ' + provider }, 404);
        const meta = getProviderUrls(keyEntry);
        if (!meta.modelsUrl) return json({ ok: false, error: 'No models URL for ' + provider }, 400);
        const r = meta.type === 'gemini'
          ? await fetch(`${meta.modelsUrl}?key=${encodeURIComponent(keyEntry.value)}`)
          : await fetch(meta.modelsUrl, { headers: { Authorization: `Bearer ${keyEntry.value}` } });
        const data = await r.json().catch(() => ({}));
        if (!r.ok) return json({ ok: false, error: `HTTP ${r.status}` }, 502);
        const models = meta.type === 'gemini'
          ? (data.models || []).map((m) => String(m.name || '').replace(/^models\//, '')).filter(Boolean)
          : (data.data || data || []).map((m) => String(m.id || '')).filter(Boolean);
        return json({ ok: true, provider, models: models.sort() });
      }

      if (path === '/v1/admin/ai/test' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Admin access required' }, 403);
        const body = await request.json().catch(() => ({}));
        const keyName = String(body?.key_name || '').trim();
        const keys = await loadAllAiKeys(env, true);
        const keyEntry = keys.find((k) => k.name === keyName && k.value);
        if (!keyEntry) return json({ ok: false, error: 'Key not found or empty' }, 404);
        const cfg = await loadAiSettings(env);
        const model = String(body?.model || '').trim() || resolveModelForProvider(keyEntry.provider, cfg, env);
        const t0 = Date.now();
        try {
          await callAiProvider(keyEntry, model, 'Reply with OK only.', { ...cfg, max_tokens: 16, temperature: 0 });
          return json({ ok: true, key_name: keyName, model, latency_ms: Date.now() - t0 });
        } catch (err) {
          return json({ ok: false, error: String(err?.message || err), model }, 502);
        }
      }

      // ── Universal AI Explain / Summary Endpoint (all app blocks + subtitles) ─
      if (path === '/v1/ai/explain' && request.method === 'POST') {
        const cfg = await loadAiSettings(env);
        if (!cfg.summary_enabled) return json({ ok: false, error: 'AI assistant is currently paused.' }, 503);
        const session = await getSessionUser(request, env);
        const userId = session ? session.user.id : (request.headers.get('CF-Connecting-IP') || 'anon');
        const day = nowIso().slice(0, 10);
        const uRow = await env.DB.prepare(
          'SELECT COUNT(*) AS cnt FROM ai_usage WHERE user_id = ? AND day = ?'
        ).bind(userId, day).first().catch(() => ({ cnt: 0 }));
        if (Number(uRow?.cnt || 0) >= cfg.daily_limit) {
          return json({ ok: false, error: 'Daily limit reached. Please try again tomorrow.' }, 429);
        }
        const body = await request.json().catch(() => ({}));
        const blockType = String(body?.block_type || 'content').trim().slice(0, 40);
        const title = String(body?.title || '').trim().slice(0, 240);
        const selectedText = String(body?.selected_text || '').trim().slice(0, 2000);
        const content = String(body?.content || '').trim().slice(0, 6000);
        const subtitleText = String(body?.subtitle_text || '').trim().slice(0, 4000);
        const userNote = String(body?.user_note || '').trim().slice(0, 800);
        if (!selectedText && !content && !subtitleText && !title) {
          return json({ ok: false, error: 'Nothing selected to explain.' }, 400);
        }
        const cacheKey = await sha256Hex(JSON.stringify({
          v: 1,
          b: blockType.toLowerCase(),
          t: title.toLowerCase(),
          s: selectedText.toLowerCase(),
          sub: subtitleText.slice(0, 500).toLowerCase(),
          n: userNote.toLowerCase(),
        }));
        if (cfg.cache_enabled) {
          const cached = await getAiCache(env, cacheKey);
          if (cached) {
            return json({ ok: true, answer: cached, summary: cached, cached: true });
          }
        }
        const allKeys = await loadAllAiKeys(env, true);
        const activeKeys = allKeys.filter((k) => k.value && k.enabled !== false && !cfg.disabled_keys.includes(k.name));
        if (!activeKeys.length) return json({ ok: false, error: 'AI explanation is not available right now.' }, 503);
        const ordered = [...activeKeys].sort((a, b) => {
          const ia = cfg.priority.indexOf(a.provider);
          const ib = cfg.priority.indexOf(b.provider);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        const parts = [
          `Platform Context:\n${cfg.platform_knowledge || DEFAULT_PLATFORM_KNOWLEDGE}`,
          `Block Type: ${blockType}`,
        ];
        if (title) parts.push(`Title: ${title}`);
        if (selectedText) parts.push(`Selected Text:\n${selectedText}`);
        if (content) parts.push(`Full Content Context:\n${content}`);
        if (subtitleText) parts.push(`Subtitles / Transcript:\n${subtitleText}`);
        if (userNote) parts.push(`User Note / Question:\n${userNote}`);
        parts.push(
          userNote
            ? 'Explain clearly and concisely, directly answering the user note using the selected text, context, and platform info. Do not mention models, APIs, or servers.'
            : 'Give a crisp, easy-to-read summary (3-5 short bullets plus 2-3 key words if helpful). Do not mention models, APIs, or servers.'
        );
        const promptText = parts.join('\n\n');
        let lastErr = '';
        for (const k of ordered) {
          const model = resolveModelForProvider(k.provider, cfg, env);
          if (!model) continue;
          try {
            const answer = await callAiProvider(k, model, promptText, cfg);
            await env.DB.prepare(
              'INSERT INTO ai_usage (user_id, day, feature, provider, model, key_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            ).bind(userId, day, 'explain', k.provider, model, k.name, nowIso()).run().catch(() => {});
            await saveAiSettings(env, { ...cfg, last_status: `${k.provider}/${model}`, last_error: '', last_used_at: nowIso() }).catch(() => {});
            if (cfg.cache_enabled) await setAiCache(env, cacheKey, blockType, answer);
            return json({ ok: true, answer, summary: answer, cached: false });
          } catch (err) {
            lastErr = `${k.name}: ${String(err?.message || err)}`;
          }
        }
        await saveAiSettings(env, { ...cfg, last_error: lastErr.slice(0, 240) }).catch(() => {});
        return json({ ok: false, error: 'AI explanation is not available right now. Please try again later.' }, 502);
      }

      // ── Public AI Summary Endpoint (zero provider/model/key leakage) ──────
      if (path === '/v1/ai/summarize' && request.method === 'POST') {
        const cfg = await loadAiSettings(env);
        if (!cfg.summary_enabled) return json({ ok: false, error: 'Summary is currently disabled.' }, 503);
        const session = await getSessionUser(request, env);
        const userId = session ? session.user.id : (request.headers.get('CF-Connecting-IP') || 'anon');
        const day = nowIso().slice(0, 10);
        const uRow = await env.DB.prepare(
          'SELECT COUNT(*) AS cnt FROM ai_usage WHERE user_id = ? AND day = ? AND feature = ?'
        ).bind(userId, day, 'summary').first().catch(() => ({ cnt: 0 }));
        if (Number(uRow?.cnt || 0) >= cfg.daily_limit) {
          return json({ ok: false, error: 'Daily summary limit reached. Try again tomorrow.' }, 429);
        }
        const body = await request.json().catch(() => ({}));
        const title = String(body?.title || '').trim().slice(0, 240);
        const text = String(body?.body || '').trim().slice(0, 8000);
        if (text.length < 40) return json({ ok: false, error: 'Article text is too short to summarize.' }, 400);

        const allKeys = await loadAllAiKeys(env, true);
        const activeKeys = allKeys.filter((k) => k.value && k.enabled !== false && !cfg.disabled_keys.includes(k.name));
        if (!activeKeys.length) return json({ ok: false, error: 'Summary is not available right now.' }, 503);
        const ordered = [...activeKeys].sort((a, b) => {
          const ia = cfg.priority.indexOf(a.provider);
          const ib = cfg.priority.indexOf(b.provider);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
        const promptText = `Title: ${title}\n\nArticle:\n${text}`;
        let lastErr = '';
        for (const k of ordered) {
          const model = resolveModelForProvider(k.provider, cfg, env);
          if (!model) continue;
          try {
            const summary = await callAiProvider(k, model, promptText, cfg);
            await env.DB.prepare(
              'INSERT INTO ai_usage (user_id, day, feature, provider, model, key_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
            ).bind(userId, day, 'summary', k.provider, model, k.name, nowIso()).run().catch(() => {});
            await saveAiSettings(env, { ...cfg, last_status: `${k.provider}/${model}`, last_error: '', last_used_at: nowIso() }).catch(() => {});
            return json({ ok: true, summary });
          } catch (err) {
            lastErr = `${k.name}: ${String(err?.message || err)}`;
          }
        }
        await saveAiSettings(env, { ...cfg, last_error: lastErr.slice(0, 240) }).catch(() => {});
        return json({ ok: false, error: 'Summary is not available right now. Please try again later.' }, 502);
      }

      // ── Health ──────────────────────────────────────────────────────────
      if (path === '/' || path === '/v1/health') {
        const counts = await getCounts(env);
        return json({
          ok: true,
          service: 'eduapi.uzarticle.online',
          version: '2.3.0-d1',
          counts,
        }, 200, 15);
      }

      // ── Event-Based Delta Sync Endpoints (SYNC_SECRET required) ─────────
      if (path.startsWith('/sync/')) {
        if (!isSyncAuthorized(request, env)) {
          return json({ ok: false, error: 'Unauthorized sync secret' }, 401);
        }

        // Single-item upsert (preferred event-based sync)
        if (path === '/sync/item' && (request.method === 'POST' || request.method === 'PUT')) {
          const body = await request.json().catch(() => null);
          const col = String(body?.collection || '').trim().toLowerCase();
          if (!COLLECTIONS.has(col)) {
            return json({ ok: false, error: 'Invalid collection' }, 400);
          }
          const item = body?.item;
          if (!item || typeof item !== 'object') {
            return json({ ok: false, error: 'Missing item object' }, 400);
          }
          const itemId = String(body?.item_id || item.id || item.slug || '').trim();
          if (!itemId) {
            return json({ ok: false, error: 'Missing item_id' }, 400);
          }
          const slug = String(body?.slug || item.slug || itemId).trim();
          const ts = nowIso();
          await env.DB.prepare(
            `INSERT INTO content_items (collection, item_id, slug, payload_json, updated_at)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(collection, item_id) DO UPDATE SET
               slug = excluded.slug,
               payload_json = excluded.payload_json,
               updated_at = excluded.updated_at`
          ).bind(col, itemId, slug, JSON.stringify(item), ts).run();
          await logSync(env, 'upsert', col, itemId);
          return json({ ok: true, event: 'upsert', collection: col, item_id: itemId, updated_at: ts });
        }

        // Single-item delete
        if ((path === '/sync/delete' && request.method === 'POST') || (path === '/sync/item' && request.method === 'DELETE')) {
          const body = await request.json().catch(() => null);
          const col = String(body?.collection || url.searchParams.get('collection') || '').trim().toLowerCase();
          const itemId = String(body?.item_id || url.searchParams.get('item_id') || '').trim();
          if (!COLLECTIONS.has(col) || !itemId) {
            return json({ ok: false, error: 'collection and item_id required' }, 400);
          }
          await env.DB.prepare(
            'DELETE FROM content_items WHERE collection = ? AND (item_id = ? OR slug = ?)'
          ).bind(col, itemId, itemId).run();
          await logSync(env, 'delete', col, itemId);
          return json({ ok: true, event: 'delete', collection: col, item_id: itemId });
        }

        // Upsert user from main website MySQL
        if (path === '/sync/user' && request.method === 'POST') {
          const body = await request.json().catch(() => null);
          const email = normalizeEmail(body?.email);
          if (!email || !email.includes('@')) {
            return json({ ok: false, error: 'Valid email required' }, 400);
          }
          const existing = await env.DB.prepare('SELECT id, salt, pass_hash FROM users WHERE email = ?').bind(email).first();
          const id = String(body?.id || existing?.id || `usr_${randomHex(8)}`);
          const name = String(body?.name || email.split('@')[0]).trim().slice(0, 80);
          const username = normalizeUsername(body?.username || '');
          const avatarUrl = sanitizeAvatarUrl(body?.avatar_url || '');
          const bio = String(body?.bio || '').trim().slice(0, 300);
          const phone = String(body?.phone || '').trim().slice(0, 32);
          const verified = body?.verified ? 1 : 0;
          const role = String(body?.role || 'user').trim().slice(0, 20);
          const ts = nowIso();

          let salt = existing?.salt || '';
          let passHash = existing?.pass_hash || '';
          if (typeof body?.password === 'string' && body.password.length >= 6) {
            salt = randomHex(16);
            passHash = await hashPassword(body.password, salt);
          }

          await env.DB.prepare(
            `INSERT INTO users (id, name, username, email, phone, avatar_url, bio, verified, role, salt, pass_hash, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(email) DO UPDATE SET
               name = excluded.name,
               username = CASE WHEN excluded.username <> '' THEN excluded.username ELSE users.username END,
               avatar_url = CASE WHEN excluded.avatar_url <> '' THEN excluded.avatar_url ELSE users.avatar_url END,
               bio = CASE WHEN excluded.bio <> '' THEN excluded.bio ELSE users.bio END,
               phone = CASE WHEN excluded.phone <> '' THEN excluded.phone ELSE users.phone END,
               verified = excluded.verified,
               role = excluded.role,
               salt = CASE WHEN excluded.salt <> '' THEN excluded.salt ELSE users.salt END,
               pass_hash = CASE WHEN excluded.pass_hash <> '' THEN excluded.pass_hash ELSE users.pass_hash END,
               updated_at = excluded.updated_at`
          ).bind(id, name, username, email, phone, avatarUrl, bio, verified, role, salt, passHash, ts, ts).run();
          await logSync(env, 'upsert', 'users', id);
          return json({ ok: true, event: 'upsert', collection: 'users', id, email });
        }

        // One-time bulk seed for a single collection
        const colMatch = path.match(/^\/sync\/collection\/([a-z0-9_]+)$/i);
        if (colMatch && request.method === 'POST') {
          const col = colMatch[1].toLowerCase();
          if (!COLLECTIONS.has(col)) return json({ ok: false, error: 'Invalid collection' }, 400);
          const body = await request.json().catch(() => null);
          const items = Array.isArray(body?.items) ? body.items : [];
          const ts = nowIso();
          const stmts = items.map((item, idx) => {
            const itemId = String(item?.id || item?.slug || `${col}_${idx}`).trim();
            const slug = String(item?.slug || itemId).trim();
            return env.DB.prepare(
              `INSERT INTO content_items (collection, item_id, slug, payload_json, updated_at)
               VALUES (?, ?, ?, ?, ?)
               ON CONFLICT(collection, item_id) DO UPDATE SET
                 slug = excluded.slug,
                 payload_json = excluded.payload_json,
                 updated_at = excluded.updated_at`
            ).bind(col, itemId, slug, JSON.stringify(item), ts);
          });
          if (stmts.length > 0) await env.DB.batch(stmts);
          await logSync(env, 'seed', col, `${stmts.length}_items`);
          return json({ ok: true, collection: col, synced: stmts.length });
        }

        // App config sync
        if (path === '/sync/app-config' && request.method === 'POST') {
          const body = await request.json().catch(() => null);
          if (!body || typeof body !== 'object') return json({ ok: false, error: 'Invalid config' }, 400);
          const ts = nowIso();
          await env.DB.prepare(
            `INSERT INTO app_config (key, value_json, updated_at)
             VALUES ('default', ?, ?)
             ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
          ).bind(JSON.stringify(body), ts).run();
          return json({ ok: true, updated_at: ts });
        }

        // Sync audit log
        if (path === '/sync/log' && request.method === 'GET') {
          const { results } = await env.DB.prepare(
            'SELECT id, event_type, collection, item_id, created_at FROM sync_log ORDER BY id DESC LIMIT 50'
          ).all();
          return json({ ok: true, items: results || [] });
        }

        return json({ ok: false, error: 'Unknown sync endpoint' }, 404);
      }

      // ── Auth: Email + @username + Password ──────────────────────────────
      if (path === '/v1/auth/register' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        const name = String(body?.name || body?.display_name || '').trim().slice(0, 80);
        const email = normalizeEmail(body?.email);
        const password = String(body?.password || '');
        const rawUsername = String(body?.username || '').trim();
        const username = rawUsername ? normalizeUsername(rawUsername) : await generateAutoUsername(env);
        const avatarUrl = sanitizeAvatarUrl(body?.avatar_url || '');

        if (!name || !email || !email.includes('@')) {
          return json({ ok: false, error: 'Name and valid email are required' }, 400);
        }
        if (password.length < 6) {
          return json({ ok: false, error: 'Password must be at least 6 characters' }, 400);
        }
        if (username && !isValidUsername(username)) {
          return json({ ok: false, error: 'Username must be 3-24 characters (a-z, 0-9, _)' }, 400);
        }
        if (rawUsername && RESERVED_USERNAMES.has(username)) {
          return json({ ok: false, error: 'This username is reserved' }, 403);
        }

        const dupEmail = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (dupEmail) {
          return json({ ok: false, error: 'An account with this email already exists' }, 409);
        }
        if (username) {
          const dupUser = await env.DB.prepare('SELECT id FROM users WHERE lower(username) = ?').bind(username).first();
          if (dupUser) {
            return json({ ok: false, error: 'This username is already taken' }, 409);
          }
        }

        const id = `usr_${randomHex(8)}`;
        const salt = randomHex(16);
        const passHash = await hashPassword(password, salt);
        const ts = nowIso();
        await env.DB.prepare(
          `INSERT INTO users (id, name, username, email, phone, avatar_url, bio, verified, role, salt, pass_hash, created_at, updated_at)
           VALUES (?, ?, ?, ?, '', ?, '', 0, 'user', ?, ?, ?, ?)`
        ).bind(id, name, username, email, avatarUrl, salt, passHash, ts, ts).run();

        const token = await createSessionWithAlert(env, request, id, body, true);

        return json({
          ok: true,
          token,
          user: selfUser({ id, name, username, email, phone: '', avatar_url: avatarUrl, bio: '', verified: 0, role: 'user', created_at: ts }),
        }, 201);
      }

      if (path === '/v1/auth/login' && request.method === 'POST') {
        const body = await request.json().catch(() => null);
        const identifier = String(body?.email || body?.username || '').trim().toLowerCase();
        const password = String(body?.password || '');

        if (!identifier || !password) {
          return json({ ok: false, error: 'Email/username and password are required' }, 400);
        }

        let row = null;
        if (identifier.includes('@') && !identifier.startsWith('@')) {
          row = await env.DB.prepare('SELECT * FROM users WHERE lower(email) = ? LIMIT 1').bind(identifier).first();
        } else {
          const uname = normalizeUsername(identifier);
          row = await env.DB.prepare('SELECT * FROM users WHERE lower(username) = ? LIMIT 1').bind(uname).first();
        }

        if (!row) {
          return json({ ok: false, error: 'Account not found. Please register first.' }, 401);
        }
        if (!row.salt || !row.pass_hash) {
          return json({ ok: false, error: 'Password is not set for this account yet.' }, 401);
        }
        const computed = await hashPassword(password, row.salt);
        if (!timingSafeEqual(computed, row.pass_hash)) {
          return json({ ok: false, error: 'Incorrect password.' }, 401);
        }

        const token = await createSessionWithAlert(env, request, row.id, body, false);

        return json({ ok: true, token, user: selfUser(row) });
      }

      if (path === '/v1/auth/logout' && request.method === 'POST') {
        const token = extractBearer(request);
        if (token) {
          await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
        }
        return json({ ok: true });
      }

      // ── Ephemeral Admin Panel (loaded only for role=admin, wiped on Exit) ─
      if (path === '/v1/admin/session' && request.method === 'POST') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        if (session.user.role !== 'admin') return json({ ok: false, error: 'Admin access required' }, 403);
        const adminToken = `adm_${randomHex(24)}`;
        const createdAt = nowIso();
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
        await env.DB.prepare(
          'INSERT INTO admin_sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)'
        ).bind(adminToken, session.user.id, createdAt, expiresAt).run();
        return json({
          ok: true,
          admin_token: adminToken,
          expires_at: expiresAt,
          panel_html: buildAdminPanelHtml(adminToken, expiresAt),
        });
      }

      if (path === '/v1/admin/exit' && request.method === 'POST') {
        const tok = String(request.headers.get('X-Admin-Token') || '').trim();
        if (tok) {
          await env.DB.prepare('DELETE FROM admin_sessions WHERE token = ?').bind(tok).run().catch(() => {});
        }
        return json({ ok: true, exited: true });
      }

      if (path === '/v1/admin/users' && request.method === 'GET') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Temporary admin session expired or invalid' }, 401);
        let results = [];
        try {
          ({ results } = await env.DB.prepare(
            'SELECT id, name, username, email, verified, is_premium, role, created_at FROM users ORDER BY created_at DESC LIMIT 100'
          ).all());
        } catch {
          ({ results } = await env.DB.prepare(
            'SELECT id, name, username, email, verified, 0 AS is_premium, role, created_at FROM users ORDER BY created_at DESC LIMIT 100'
          ).all());
        }
        return json({ ok: true, users: results || [] });
      }

      if (path === '/v1/admin/users' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Temporary admin session expired or invalid' }, 401);
        const body = await request.json().catch(() => null);
        const name = String(body?.name || '').trim().slice(0, 80);
        const email = normalizeEmail(body?.email);
        const password = String(body?.password || '');
        const rawUsername = String(body?.username || '').trim();
        const username = rawUsername ? normalizeUsername(rawUsername) : await generateAutoUsername(env);
        if (!name || !email || !email.includes('@') || password.length < 6) {
          return json({ ok: false, error: 'Name, valid email, and password (min 6) are required' }, 400);
        }
        const id = `usr_${randomHex(8)}`;
        const salt = randomHex(16);
        const passHash = await hashPassword(password, salt);
        const ts = nowIso();
        // If another user already holds this username, automatically bump them to @<name>1, @<name>2, ...
        const reclaimed = rawUsername ? await reclaimUsernameIfTaken(env, username, '') : null;
        // Admin-created accounts automatically receive verified=1 & is_premium=1, and bypass RESERVED_USERNAMES
        try {
          await env.DB.prepare(
            `INSERT INTO users (id, name, username, email, phone, avatar_url, bio, verified, is_premium, role, salt, pass_hash, created_at, updated_at)
             VALUES (?, ?, ?, ?, '', '', '', 1, 1, 'user', ?, ?, ?, ?)`
          ).bind(id, name, username, email, salt, passHash, ts, ts).run();
        } catch (e) {
          return json({ ok: false, error: String(e?.message || e) }, 400);
        }
        return json({ ok: true, user: { id, name, username, email, verified: true, is_premium: true, role: 'user' } }, 201);
      }

      const admUserMatch = path.match(/^\/v1\/admin\/users\/([^/]+)$/);
      if (admUserMatch && request.method === 'PATCH') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Temporary admin session expired or invalid' }, 401);
        const targetId = decodeURIComponent(admUserMatch[1]);
        const body = await request.json().catch(() => null);
        const row = await env.DB.prepare('SELECT id, username, verified, role FROM users WHERE id = ?').bind(targetId).first();
        if (!row) return json({ ok: false, error: 'User not found' }, 404);
        const verified = body?.verified !== undefined ? (body.verified ? 1 : 0) : row.verified;
        const isPremium = body?.is_premium !== undefined ? (body.is_premium ? 1 : 0) : 0;
        const role = body?.role ? String(body.role).slice(0, 20) : row.role;
        let nextUsername = row.username || '';
        let reclaimed = null;
        if (body?.username !== undefined) {
          const desired = normalizeUsername(body.username);
          if (desired && isValidUsername(desired)) {
            reclaimed = await reclaimUsernameIfTaken(env, desired, targetId);
            nextUsername = desired;
          }
        }
        try {
          await env.DB.prepare(
            'UPDATE users SET username = ?, verified = ?, is_premium = ?, role = ?, updated_at = ? WHERE id = ?'
          ).bind(nextUsername, verified, isPremium, role, nowIso(), targetId).run();
        } catch {
          await env.DB.prepare(
            'UPDATE users SET username = ?, verified = ?, role = ?, updated_at = ? WHERE id = ?'
          ).bind(nextUsername, verified, role, nowIso(), targetId).run();
        }
        return json({ ok: true, id: targetId, username: nextUsername, verified: Boolean(verified), is_premium: Boolean(isPremium), role, reclaimed });
      }

      if (path === '/v1/admin/content' && request.method === 'POST') {
        const adm = await getAdminSession(request, env);
        if (!adm) return json({ ok: false, error: 'Temporary admin session expired or invalid' }, 401);
        const body = await request.json().catch(() => null);
        const col = String(body?.collection || 'articles').trim().toLowerCase();
        if (!COLLECTIONS.has(col)) return json({ ok: false, error: 'Invalid collection' }, 400);
        const title = String(body?.title || '').trim();
        const content = String(body?.content || '').trim();
        const level = String(body?.level || 'B2').trim();
        if (!title || !content) return json({ ok: false, error: 'Title and content required' }, 400);
        const id = `${col}_${randomHex(6)}`;
        const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || id;
        const ts = nowIso();
        const item = { id, slug, title, excerpt: content.slice(0, 140), summary: content.slice(0, 140), content, level, created_at: ts };
        await env.DB.prepare(
          'INSERT INTO content_items (collection, item_id, slug, payload_json, updated_at) VALUES (?, ?, ?, ?, ?)'
        ).bind(col, id, slug, JSON.stringify(item), ts).run();
        return json({ ok: true, collection: col, item }, 201);
      }

      // ── Active Devices / Sessions ──────────────────────────────────────
      if (path === '/v1/sessions' && request.method === 'GET') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        let items = [];
        try {
          const { results } = await env.DB.prepare(
            'SELECT token, device_name, os_version, location, created_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30'
          ).bind(session.user.id).all();
          items = (results || []).map((r) => ({
            id: r.token.slice(0, 12),
            device_name: r.device_name || 'Unknown device',
            os_version: r.os_version || '',
            location: r.location || 'Unknown location',
            created_at: r.created_at,
            is_current: r.token === session.token,
          }));
        } catch {
          const { results } = await env.DB.prepare(
            'SELECT token, created_at FROM sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 30'
          ).bind(session.user.id).all();
          items = (results || []).map((r) => ({
            id: r.token.slice(0, 12),
            device_name: 'Active Session',
            os_version: '',
            location: 'Cloudflare Edge',
            created_at: r.created_at,
            is_current: r.token === session.token,
          }));
        }
        return json({ ok: true, sessions: items });
      }

      const sessDelMatch = path.match(/^\/v1\/sessions\/([a-z0-9_]+)$/i);
      if (sessDelMatch && request.method === 'DELETE') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const prefix = sessDelMatch[1];
        await env.DB.prepare(
          'DELETE FROM sessions WHERE user_id = ? AND substr(token, 1, 12) = ?'
        ).bind(session.user.id, prefix).run();
        return json({ ok: true, terminated: prefix });
      }

      if (path === '/v1/auth/change-password' && request.method === 'POST') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const body = await request.json().catch(() => null);
        const currentPw = String(body?.current_password || '');
        const newPw = String(body?.new_password || '');
        if (newPw.length < 6) return json({ ok: false, error: 'New password must be at least 6 characters' }, 400);
        const uRow = await env.DB.prepare('SELECT salt, pass_hash FROM users WHERE id = ?').bind(session.user.id).first();
        if (!uRow || !uRow.salt || !uRow.pass_hash) return json({ ok: false, error: 'Account password not set' }, 400);
        const computed = await hashPassword(currentPw, uRow.salt);
        if (!timingSafeEqual(computed, uRow.pass_hash)) return json({ ok: false, error: 'Current password is incorrect' }, 401);
        const newSalt = randomHex(16);
        const newHash = await hashPassword(newPw, newSalt);
        await env.DB.prepare('UPDATE users SET salt = ?, pass_hash = ?, updated_at = ? WHERE id = ?').bind(newSalt, newHash, nowIso(), session.user.id).run();
        return json({ ok: true, updated: true });
      }

      if (path === '/v1/me/export' && request.method === 'GET') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const { results: actions } = await env.DB.prepare('SELECT action_type, target_type, target_id, created_at FROM user_actions WHERE user_id = ?').bind(session.user.id).all();
        const { results: chats } = await env.DB.prepare('SELECT room, sender_name, text, created_at FROM chat_messages WHERE owner_user_id = ? ORDER BY created_at DESC LIMIT 200').bind(session.user.id).all();
        return json({
          ok: true,
          exported_at: nowIso(),
          user: selfUser(session.user),
          actions: actions || [],
          recent_messages: chats || [],
        });
      }

      // ── Authenticated Profile (/v1/me) ──────────────────────────────────
      // ── Avatar Upload & Public Serving (R2 MEDIA_R2) ──────────────────
      const avatarGetMatch = path.match(/^\/v1\/avatar\/([a-zA-Z0-9._-]+)$/);
      if (avatarGetMatch && request.method === 'GET') {
        if (!env.MEDIA_R2) return json({ ok: false, error: 'Storage unavailable' }, 503);
        const key = `avatars/${avatarGetMatch[1]}`;
        const obj = await env.MEDIA_R2.get(key);
        if (!obj) return new Response('Not found', { status: 404 });
        const headers = new Headers();
        obj.writeHttpMetadata(headers);
        if (!headers.get('Content-Type')) headers.set('Content-Type', 'image/jpeg');
        headers.set('Cache-Control', 'public, max-age=31536000, immutable');
        headers.set('Access-Control-Allow-Origin', '*');
        return new Response(obj.body, { status: 200, headers });
      }

      if (path === '/v1/me/avatar' && request.method === 'POST') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        if (!env.MEDIA_R2) return json({ ok: false, error: 'Storage unavailable' }, 503);
        const ct = String(request.headers.get('Content-Type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
        const allowed = { 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
        const ext = allowed[ct] || 'jpg';
        const buf = await request.arrayBuffer();
        if (!buf || buf.byteLength < 64) return json({ ok: false, error: 'Empty image' }, 400);
        if (buf.byteLength > 3 * 1024 * 1024) return json({ ok: false, error: 'Image must be under 3 MB' }, 413);
        const filename = `${session.user.id}_${Date.now()}.${ext}`;
        const key = `avatars/${filename}`;
        await env.MEDIA_R2.put(key, buf, { httpMetadata: { contentType: allowed[ct] ? ct : 'image/jpeg' } });
        const avatarUrl = `https://eduapi.uzarticle.online/v1/avatar/${filename}`;
        await env.DB.prepare('UPDATE users SET avatar_url = ?, updated_at = ? WHERE id = ?')
          .bind(avatarUrl, nowIso(), session.user.id).run();
        return json({ ok: true, avatar_url: avatarUrl });
      }

      const APPEARANCE_THEMES = new Set(['ocean', 'violet', 'emerald', 'sunset', 'midnight', 'gold']);
      const APPEARANCE_PATTERNS = new Set(['none', 'stars', 'waves', 'grid', 'diamonds']);
      const APPEARANCE_BADGES = new Set(['none', 'verified_star', 'diamond', 'bolt', 'crown', 'flame', 'book', 'spark', 'shield']);

      async function getAppearance(db, userId, isPremium) {
        const fallback = isPremium
          ? { theme: 'ocean', pattern: 'stars', badge: 'verified_star' }
          : { theme: 'ocean', pattern: 'none', badge: 'none' };
        try {
          await db.prepare(
            `CREATE TABLE IF NOT EXISTS user_appearance (
               user_id TEXT PRIMARY KEY,
               theme TEXT NOT NULL DEFAULT 'ocean',
               pattern TEXT NOT NULL DEFAULT 'none',
               badge TEXT NOT NULL DEFAULT 'none',
               updated_at TEXT
             )`
          ).run();
          const row = await db.prepare(
            'SELECT theme, pattern, badge FROM user_appearance WHERE user_id = ?'
          ).bind(userId).first();
          if (!row) return fallback;
          return {
            theme: APPEARANCE_THEMES.has(row.theme) ? row.theme : fallback.theme,
            pattern: APPEARANCE_PATTERNS.has(row.pattern) ? row.pattern : fallback.pattern,
            badge: APPEARANCE_BADGES.has(row.badge) ? row.badge : fallback.badge,
          };
        } catch {
          return fallback;
        }
      }

      if (path === '/v1/me/appearance' && (request.method === 'PATCH' || request.method === 'PUT' || request.method === 'POST')) {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const canCustomize = Boolean(session.user.is_premium) || session.user.role === 'admin';
        if (!canCustomize) {
          return json({ ok: false, error: 'Plus membership required for profile customization' }, 403);
        }
        const body = await request.json().catch(() => null);
        const theme = APPEARANCE_THEMES.has(String(body?.theme || '')) ? String(body.theme) : 'ocean';
        const pattern = APPEARANCE_PATTERNS.has(String(body?.pattern || '')) ? String(body.pattern) : 'stars';
        const badge = APPEARANCE_BADGES.has(String(body?.badge || '')) ? String(body.badge) : 'verified_star';
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS user_appearance (
             user_id TEXT PRIMARY KEY,
             theme TEXT NOT NULL DEFAULT 'ocean',
             pattern TEXT NOT NULL DEFAULT 'none',
             badge TEXT NOT NULL DEFAULT 'none',
             updated_at TEXT
           )`
        ).run();
        await env.DB.prepare(
          `INSERT INTO user_appearance (user_id, theme, pattern, badge, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             theme = excluded.theme,
             pattern = excluded.pattern,
             badge = excluded.badge,
             updated_at = excluded.updated_at`
        ).bind(session.user.id, theme, pattern, badge, nowIso()).run();
        return json({ ok: true, appearance: { theme, pattern, badge } });
      }

      if (path === '/v1/me') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);

        if (request.method === 'GET') {
          const appearance = await getAppearance(env.DB, session.user.id, Boolean(session.user.is_premium) || session.user.role === 'admin');
          return json({ ok: true, user: { ...selfUser(session.user), is_premium: Boolean(session.user.is_premium) || session.user.role === 'admin', appearance } });
        }

        if (request.method === 'PATCH' || request.method === 'PUT') {
          const body = await request.json().catch(() => null);
          const nameRaw = body?.name !== undefined ? body.name : body?.display_name;
          const name = nameRaw !== undefined ? String(nameRaw).trim().slice(0, 80) : session.user.name;
          const username = body?.username !== undefined ? normalizeUsername(body.username) : session.user.username;
          const bio = body?.bio !== undefined ? String(body.bio).trim().slice(0, 300) : session.user.bio;
          const phone = body?.phone !== undefined ? String(body.phone).trim().slice(0, 32) : session.user.phone;
          const incomingAv = body?.avatar_url !== undefined ? String(body.avatar_url).trim() : null;
          const avatarUrl = (incomingAv !== null && (incomingAv === '' || incomingAv.startsWith('http://') || incomingAv.startsWith('https://')))
            ? sanitizeAvatarUrl(incomingAv)
            : session.user.avatar_url;

          if (!name) return json({ ok: false, error: 'Name cannot be empty' }, 400);
          if (username && !isValidUsername(username)) {
            return json({ ok: false, error: 'Username must be 3-24 characters (a-z, 0-9, _)' }, 400);
          }
          if (username && username !== (session.user.username || '').toLowerCase()) {
            if (session.user.role !== 'admin' && RESERVED_USERNAMES.has(username)) {
              return json({ ok: false, error: 'This username is reserved' }, 403);
            }
            const dup = await env.DB.prepare(
              'SELECT id FROM users WHERE lower(username) = ? AND id <> ?'
            ).bind(username, session.user.id).first();
            if (dup) return json({ ok: false, error: 'This username is already taken' }, 409);
          }

          await env.DB.prepare(
            `UPDATE users SET name = ?, username = ?, bio = ?, phone = ?, avatar_url = ?, updated_at = ?
             WHERE id = ?`
          ).bind(name, username, bio, phone, avatarUrl, nowIso(), session.user.id).run();

          let updated = null;
          try {
            updated = await env.DB.prepare(
              'SELECT id, name, username, email, phone, avatar_url, bio, verified, is_premium, role, created_at FROM users WHERE id = ?'
            ).bind(session.user.id).first();
          } catch {
            updated = await env.DB.prepare(
              'SELECT id, name, username, email, phone, avatar_url, bio, verified, 0 AS is_premium, role, created_at FROM users WHERE id = ?'
            ).bind(session.user.id).first();
          }
          const isPrem = Boolean(updated?.is_premium) || updated?.role === 'admin';
          const appearance = await getAppearance(env.DB, session.user.id, isPrem);
          return json({ ok: true, user: { ...selfUser(updated), is_premium: isPrem, appearance } });
        }
      }

      // ── Public Profile (/v1/users/:handle) ──────────────────────────────
      const userMatch = path.match(/^\/v1\/users\/([^/]+)$/);
      if (userMatch && request.method === 'GET') {
        const rawHandle = decodeURIComponent(userMatch[1]).trim();
        const uname = normalizeUsername(rawHandle);
        let row = null;
        try {
          row = await env.DB.prepare(
            `SELECT id, name, username, avatar_url, bio, verified, is_premium, role, created_at
             FROM users
             WHERE lower(username) = ? OR id = ? OR lower(name) = ?
             LIMIT 1`
          ).bind(uname, rawHandle, rawHandle.toLowerCase()).first();
        } catch {
          row = await env.DB.prepare(
            `SELECT id, name, username, avatar_url, bio, verified, 0 AS is_premium, role, created_at
             FROM users
             WHERE lower(username) = ? OR id = ? OR lower(name) = ?
             LIMIT 1`
          ).bind(uname, rawHandle, rawHandle.toLowerCase()).first();
        }

        const mediaItems = await readCollection(env, 'media', 300);
        const authored = mediaItems.filter((m) => {
          const author = String(m.author_name || m.author || '').trim().toLowerCase();
          if (row) {
            return author === row.name.toLowerCase() || (row.username && author === row.username.toLowerCase());
          }
          return author === rawHandle.toLowerCase();
        });

        if (!row && authored.length === 0) {
          return json({ ok: false, error: 'Profile not found' }, 404);
        }

        const isPrem = row ? (Boolean(row.is_premium) || row.role === 'admin') : false;
        let xp = 0;
        let streak = 0;
        let focusCount = 0;
        let appearance = null;
        if (row) {
          try {
            const wal = await env.DB.prepare(
              'SELECT xp, streak FROM user_wallet WHERE user_id = ? LIMIT 1'
            ).bind(row.id).first();
            if (wal) {
              xp = Number(wal.xp || 0);
              streak = Number(wal.streak || 0);
            }
          } catch {}
          try {
            const fsRow = await env.DB.prepare(
              "SELECT COUNT(*) AS cnt FROM focus_sessions WHERE user_id = ? AND status = 'completed'"
            ).bind(row.id).first();
            focusCount = Number(fsRow?.cnt || 0);
          } catch {}
          try {
            appearance = await getAppearance(env.DB, row.id, isPrem);
          } catch {}
        }

        const viewsCount = authored.reduce((acc, m) => acc + Number(m.views || 0), 0);
        const achievements = [];
        if (row?.verified) achievements.push({ id: 'verified', title: 'Verified', subtitle: 'Official verified account' });
        if (isPrem) achievements.push({ id: 'plus', title: 'Article Edu Plus', subtitle: 'Plus member supporter' });
        if (authored.length > 0) achievements.push({ id: 'creator', title: 'Contributor', subtitle: `${authored.length} published lessons` });
        if (streak >= 7) achievements.push({ id: 'streak_7', title: `${streak}-Day Streak`, subtitle: 'Consistent daily learner' });
        else if (streak >= 3) achievements.push({ id: 'streak_3', title: `${streak}-Day Streak`, subtitle: 'Building daily momentum' });
        if (focusCount >= 5) achievements.push({ id: 'focus_5', title: 'Focus Finisher', subtitle: `${focusCount} focus sessions completed` });
        else if (focusCount >= 1) achievements.push({ id: 'focus_1', title: 'First Focus', subtitle: 'Completed a focus session' });
        if (xp >= 500) achievements.push({ id: 'xp_500', title: 'Rising Scholar', subtitle: `${xp} XP earned` });
        else if (xp >= 100) achievements.push({ id: 'xp_100', title: 'Active Learner', subtitle: `${xp} XP earned` });

        const profile = row
          ? {
              ...publicUser(row),
              is_premium: isPrem,
              role: row.role || 'user',
              status: appearance?.badge && appearance.badge !== 'none' ? appearance.badge.replace(/_/g, ' ') : '',
              theme: appearance?.theme || 'ocean',
              badge: appearance?.badge || 'none',
            }
          : {
              id: `creator_${uname || 'unknown'}`,
              name: rawHandle,
              username: uname,
              avatar_url: '',
              bio: 'Article contributor',
              verified: false,
              is_premium: false,
              role: 'user',
              status: '',
              theme: 'ocean',
              badge: 'none',
              created_at: '',
            };

        return json({
          ok: true,
          profile,
          stats: {
            media_count: authored.length,
            views_count: viewsCount,
            xp,
            streak,
            focus_sessions: focusCount,
          },
          achievements,
          media: authored,
        }, 200, 30);
      }

      // ── D1 Wallet, Daily Spin, Streak Check-in & Leaderboard ────────────
      if (path === '/v1/wallet' && request.method === 'GET') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const w = await ensureWallet(env, session.user.id);
        return json({ ok: true, wallet: w });
      }

      if (path === '/v1/wallet/spin' && request.method === 'POST') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const w = await ensureWallet(env, session.user.id);
        const today = nowIso().slice(0, 10);
        if (w.last_spin_date === today) {
          return json({ ok: false, error: 'Already spun today. Come back tomorrow!', wallet: w }, 429);
        }
        const prizes = [10, 15, 20, 25, 35, 50, 75, 100];
        const reward = prizes[Math.floor(Math.random() * prizes.length)];
        const newCoins = Number(w.coins || 0) + reward;
        const newXp = Number(w.xp || 0) + 20;
        const ts = nowIso();
        await env.DB.prepare(
          'UPDATE user_wallet SET coins = ?, xp = ?, last_spin_date = ?, updated_at = ? WHERE user_id = ?'
        ).bind(newCoins, newXp, today, ts, session.user.id).run();
        return json({ ok: true, reward_coins: reward, reward_xp: 20, wallet: { ...w, coins: newCoins, xp: newXp, last_spin_date: today, updated_at: ts } });
      }

      if (path === '/v1/wallet/checkin' && request.method === 'POST') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const w = await ensureWallet(env, session.user.id);
        const today = nowIso().slice(0, 10);
        if (w.last_study_date === today) {
          return json({ ok: true, already_checked_in: true, wallet: w });
        }
        const yest = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const newStreak = w.last_study_date === yest ? Number(w.streak || 0) + 1 : 1;
        const newCoins = Number(w.coins || 0) + 10;
        const newXp = Number(w.xp || 0) + 15;
        const ts = nowIso();
        await env.DB.prepare(
          'UPDATE user_wallet SET coins = ?, xp = ?, streak = ?, last_study_date = ?, updated_at = ? WHERE user_id = ?'
        ).bind(newCoins, newXp, newStreak, today, ts, session.user.id).run();
        return json({ ok: true, already_checked_in: false, reward_coins: 10, reward_xp: 15, wallet: { ...w, coins: newCoins, xp: newXp, streak: newStreak, last_study_date: today, updated_at: ts } });
      }

      if (path === '/v1/leaderboard' && request.method === 'GET') {
        try {
          const { results } = await env.DB.prepare(
            `SELECT u.id, u.name, u.username, u.verified, u.is_premium, w.coins, w.xp, w.streak
             FROM user_wallet w
             JOIN users u ON u.id = w.user_id
             ORDER BY w.xp DESC, w.streak DESC
             LIMIT 30`
          ).all();
          return json({ ok: true, items: results || [] }, 200, 30);
        } catch {
          return json({ ok: true, items: [] }, 200, 15);
        }
      }

      // ── User Actions (Likes / Bookmarks) ────────────────────────────────
      if (path === '/v1/actions' && request.method === 'GET') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const { results } = await env.DB.prepare(
          'SELECT action_type, target_type, target_id, created_at FROM user_actions WHERE user_id = ? ORDER BY created_at DESC'
        ).bind(session.user.id).all();
        return json({ ok: true, items: results || [] });
      }

      if (path === '/v1/actions/toggle' && request.method === 'POST') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const body = await request.json().catch(() => null);
        const actionType = String(body?.action_type || '').trim().toLowerCase();
        const targetType = String(body?.target_type || '').trim().toLowerCase();
        const targetId = String(body?.target_id || '').trim();
        if (!['like', 'bookmark'].includes(actionType) || !targetType || !targetId) {
          return json({ ok: false, error: 'action_type (like|bookmark), target_type, target_id required' }, 400);
        }
        const exists = await env.DB.prepare(
          'SELECT 1 FROM user_actions WHERE user_id = ? AND action_type = ? AND target_type = ? AND target_id = ?'
        ).bind(session.user.id, actionType, targetType, targetId).first();
        if (exists) {
          await env.DB.prepare(
            'DELETE FROM user_actions WHERE user_id = ? AND action_type = ? AND target_type = ? AND target_id = ?'
          ).bind(session.user.id, actionType, targetType, targetId).run();
          return json({ ok: true, active: false });
        }
        await env.DB.prepare(
          'INSERT INTO user_actions (user_id, action_type, target_type, target_id, created_at) VALUES (?, ?, ?, ?, ?)'
        ).bind(session.user.id, actionType, targetType, targetId, nowIso()).run();
        return json({ ok: true, active: true });
      }

      // ── 24/7 Edge Chat & 1:1 Direct Messages ────────────────────────────
      const makeDmRoomId = (a, b) => {
        const pair = [String(a).toLowerCase(), String(b).toLowerCase()].sort();
        return `dm_${pair[0]}--${pair[1]}`;
      };
      const parseDmParticipants = (roomId) => {
        if (!roomId || !roomId.startsWith('dm_')) return null;
        const body = roomId.slice(3);
        const parts = body.split('--');
        if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
        return parts;
      };

      if (path === '/v1/chats/dm' && request.method === 'POST') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const body = await request.json().catch(() => ({}));
        const targetId = String(body?.user_id || '').trim();
        const targetHandle = String(body?.username || '').trim().replace(/^@+/, '').toLowerCase();
        let peer = null;
        if (targetId) {
          peer = await env.DB.prepare(
            'SELECT id, name, username, avatar_url, bio, verified, created_at FROM users WHERE id = ?'
          ).bind(targetId).first();
        } else if (targetHandle) {
          peer = await env.DB.prepare(
            'SELECT id, name, username, avatar_url, bio, verified, created_at FROM users WHERE lower(username) = ?'
          ).bind(targetHandle).first();
        }
        if (!peer) return json({ ok: false, error: 'User not found' }, 404);
        if (peer.id === session.user.id) {
          return json({ ok: false, error: 'You cannot start a direct message with yourself' }, 400);
        }
        const roomId = makeDmRoomId(session.user.id, peer.id);
        const cntRow = await env.DB.prepare(
          'SELECT COUNT(*) AS cnt FROM chat_messages WHERE room = ?'
        ).bind(roomId).first();
        const last = await env.DB.prepare(
          'SELECT text, created_at FROM chat_messages WHERE room = ? ORDER BY created_at DESC LIMIT 1'
        ).bind(roomId).first();
        const cnt = Number(cntRow?.cnt || 0);
        const lastAt = last?.created_at || '';
        const room = {
          id: roomId,
          title: peer.name || (peer.username ? `@${peer.username}` : 'User'),
          subtitle: peer.username ? `@${peer.username}` : 'Direct message',
          type: 'dm',
          count: cnt,
          message_count: cnt,
          last_message: last?.text || '',
          last_at: lastAt,
          last_time: lastAt,
          peer: publicUser(peer),
        };
        return json({ ok: true, room });
      }

      if (path === '/v1/chats' && request.method === 'GET') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const defaultRooms = await Promise.all(
          DEFAULT_ROOMS.map(async (room) => {
            const cntRow = await env.DB.prepare(
              'SELECT COUNT(*) AS cnt FROM chat_messages WHERE room = ? AND owner_user_id = ?'
            ).bind(room.id, session.user.id).first();
            const last = await env.DB.prepare(
              'SELECT text, created_at FROM chat_messages WHERE room = ? AND owner_user_id = ? ORDER BY created_at DESC LIMIT 1'
            ).bind(room.id, session.user.id).first();
            const cnt = Number(cntRow?.cnt || 0);
            const lastAt = last?.created_at || '';
            return {
              ...room,
              count: cnt,
              message_count: cnt,
              last_message: last?.text || '',
              last_at: lastAt,
              last_time: lastAt,
            };
          })
        );

        const uidLower = String(session.user.id).toLowerCase();
        const { results: dmRows } = await env.DB.prepare(
          `SELECT DISTINCT room FROM chat_messages
           WHERE room LIKE 'dm_%' AND (lower(room) LIKE ? OR lower(room) LIKE ?)
           LIMIT 50`
        ).bind(`dm_${uidLower}--%`, `%--${uidLower}`).all();

        const dmRooms = [];
        for (const row of (dmRows || [])) {
          const rid = String(row.room || '').toLowerCase();
          const parts = parseDmParticipants(rid);
          if (!parts || !parts.includes(uidLower)) continue;
          const peerId = parts[0] === uidLower ? parts[1] : parts[0];
          const peer = await env.DB.prepare(
            'SELECT id, name, username, avatar_url, bio, verified, created_at FROM users WHERE lower(id) = ?'
          ).bind(peerId).first();
          if (!peer) continue;
          const cntRow = await env.DB.prepare(
            'SELECT COUNT(*) AS cnt FROM chat_messages WHERE room = ?'
          ).bind(rid).first();
          const last = await env.DB.prepare(
            'SELECT text, created_at FROM chat_messages WHERE room = ? ORDER BY created_at DESC LIMIT 1'
          ).bind(rid).first();
          const cnt = Number(cntRow?.cnt || 0);
          const lastAt = last?.created_at || '';
          dmRooms.push({
            id: rid,
            title: peer.name || (peer.username ? `@${peer.username}` : 'User'),
            subtitle: peer.username ? `@${peer.username}` : 'Direct message',
            type: 'dm',
            count: cnt,
            message_count: cnt,
            last_message: last?.text || '',
            last_at: lastAt,
            last_time: lastAt,
            peer: publicUser(peer),
          });
        }
        dmRooms.sort((a, b) => String(b.last_at || '').localeCompare(String(a.last_at || '')));
        return json({ ok: true, rooms: [...dmRooms, ...defaultRooms] });
      }

      if (path === '/v1/custom-emojis' || path.startsWith('/v1/custom-emojis/')) {
        const baseUrl = String(env.MEDIA_BASE_URL || 'https://media.uzarticle.online').replace(/\/+$/, '');
        const OFFICIAL_LOGO_EMOJIS = [
          { id: 'logo_pure', label: 'Article', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_pure.png`, tint: '#0066FF', adaptive: false, animated: false, official: true },
          { id: 'logo_adaptive', label: 'Adaptive', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_adaptive.png`, tint: '#38BDF8', adaptive: true, animated: false, official: true },
          { id: 'logo_rainbow', label: 'Rainbow', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_rainbow.png`, tint: '#EC4899', adaptive: false, animated: false, official: true },
          { id: 'logo_gold', label: 'Gold', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_gold.png`, tint: '#F59E0B', adaptive: false, animated: false, official: true },
          { id: 'logo_emerald', label: 'Emerald', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_emerald.png`, tint: '#10B981', adaptive: false, animated: false, official: true },
          { id: 'logo_crimson', label: 'Crimson', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_crimson.png`, tint: '#E11D48', adaptive: false, animated: false, official: true },
          { id: 'logo_violet', label: 'Violet', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_violet.png`, tint: '#7C3AED', adaptive: false, animated: false, official: true },
          { id: 'logo_sunset', label: 'Sunset', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_sunset.png`, tint: '#F97316', adaptive: false, animated: false, official: true },
          { id: 'logo_cyan', label: 'Cyan', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_cyan.png`, tint: '#06B6D4', adaptive: false, animated: false, official: true },
          { id: 'logo_midnight', label: 'Midnight', pack: 'Article', media_type: 'image', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_midnight.png`, tint: '#475569', adaptive: false, animated: false, official: true },
          { id: 'logo_anim_pulse', label: 'Pulse', pack: 'Article', media_type: 'gif', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_anim_pulse.gif`, tint: '#0066FF', adaptive: false, animated: true, official: true },
          { id: 'logo_anim_prism', label: 'Prism', pack: 'Article', media_type: 'gif', image_url: `https://raw.githubusercontent.com/masterpro-com/eduapi/main/official-emojis/article/logo_anim_prism.gif`, tint: '#A855F7', adaptive: false, animated: true, official: true },
        ];

        if (path === '/v1/custom-emojis' && request.method === 'GET') {
          let extra = [];
          try {
            const { results } = await env.DB.prepare(
              'SELECT id, owner_id, label, pack, media_type, image_url, tint, created_at FROM custom_emojis ORDER BY created_at DESC LIMIT 200'
            ).all();
            const officialIds = new Set(OFFICIAL_LOGO_EMOJIS.map((x) => x.id));
            extra = (results || []).filter((r) => !officialIds.has(String(r.id || '')));
          } catch {}
          return json({ ok: true, items: [...OFFICIAL_LOGO_EMOJIS, ...extra] }, 200, 300);
        }

        // Only admins may upload or delete official emojis (user cloud uploads disabled)
        if (path === '/v1/custom-emojis' && request.method === 'POST') {
          const session = await getSessionUser(request, env);
          if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
          if (String(session.user.role || '').toLowerCase() !== 'admin') {
            return json({ ok: false, error: 'User custom emoji uploads are disabled. Official packs only.' }, 403);
          }
          if (!env.MEDIA_R2 || typeof env.MEDIA_R2.put !== 'function') {
            return json({ ok: false, error: 'Storage temporarily unavailable.' }, 503);
          }
          await env.DB.prepare(
            `CREATE TABLE IF NOT EXISTS custom_emojis (
               id TEXT PRIMARY KEY,
               owner_id TEXT NOT NULL DEFAULT '',
               label TEXT NOT NULL,
               pack TEXT NOT NULL DEFAULT 'Article',
               media_type TEXT NOT NULL DEFAULT 'image',
               image_url TEXT NOT NULL,
               r2_key TEXT NOT NULL DEFAULT '',
               tint TEXT DEFAULT '#38BDF8',
               created_at TEXT DEFAULT CURRENT_TIMESTAMP
             )`
          ).run();
          const form = await request.formData().catch(() => null);
          if (!form) return json({ ok: false, error: 'Expected multipart form-data.' }, 400);
          const file = form.get('file');
          if (!file || typeof file.arrayBuffer !== 'function') {
            return json({ ok: false, error: 'Missing emoji file.' }, 400);
          }
          const mime = String(file.type || '').toLowerCase();
          const extMap = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/gif': 'gif' };
          const ext = extMap[mime];
          if (!ext) return json({ ok: false, error: 'Only PNG, WebP, JPG, or GIF files are allowed.' }, 400);
          const buf = await file.arrayBuffer();
          if (buf.byteLength <= 0 || buf.byteLength > 2 * 1024 * 1024) {
            return json({ ok: false, error: 'File must be under 2 MB.' }, 400);
          }
          const rawId = String(form.get('id') || `official_${randomHex(6)}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
          const id = rawId || `official_${randomHex(6)}`;
          const label = String(form.get('label') || 'Emoji').trim().slice(0, 40) || 'Emoji';
          const pack = String(form.get('pack') || 'Article').trim().slice(0, 40) || 'Article';
          const mediaType = mime === 'image/gif' ? 'gif' : 'image';
          const tint = /^#[0-9a-fA-F]{6}$/.test(String(form.get('tint') || '')) ? String(form.get('tint')) : '#38BDF8';
          const ownerId = String(session.user.id);
          const r2Key = `official-emojis/${pack.toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'article'}/${id}.${ext}`;
          const imageUrl = `${baseUrl}/${r2Key}`;
          const nowIso = new Date().toISOString();
          await env.MEDIA_R2.put(r2Key, buf, {
            httpMetadata: {
              contentType: mime,
              cacheControl: 'public, max-age=31536000, immutable',
            },
          });
          await env.DB.prepare(
            `INSERT INTO custom_emojis (id, owner_id, label, pack, media_type, image_url, r2_key, tint, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               label = excluded.label, pack = excluded.pack, media_type = excluded.media_type,
               image_url = excluded.image_url, r2_key = excluded.r2_key, tint = excluded.tint`
          ).bind(id, ownerId, label, pack, mediaType, imageUrl, r2Key, tint, nowIso).run();
          return json({
            ok: true,
            item: { id, owner_id: ownerId, label, pack, media_type: mediaType, image_url: imageUrl, tint, created_at: nowIso, official: true }
          }, 201);
        }

        const delMatch = path.match(/^\/v1\/custom-emojis\/([a-zA-Z0-9_-]+)$/);
        if (delMatch && request.method === 'DELETE') {
          const session = await getSessionUser(request, env);
          if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
          if (String(session.user.role || '').toLowerCase() !== 'admin') {
            return json({ ok: false, error: 'Forbidden' }, 403);
          }
          const id = delMatch[1];
          const existing = await env.DB.prepare(
            'SELECT id, r2_key FROM custom_emojis WHERE id = ? LIMIT 1'
          ).bind(id).first();
          if (!existing) return json({ ok: false, error: 'Not found' }, 404);
          if (existing.r2_key && env.MEDIA_R2 && typeof env.MEDIA_R2.delete === 'function') {
            try { await env.MEDIA_R2.delete(existing.r2_key); } catch {}
          }
          await env.DB.prepare('DELETE FROM custom_emojis WHERE id = ?').bind(id).run();
          return json({ ok: true, deleted: id });
        }
      }

      // ── Server-Authoritative Zero-Scroll Focus Challenge ──────────────────
      if (path === '/v1/focus/start' || path === '/v1/focus/report' || path === '/v1/focus/summary') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const userId = String(session.user.id);
        const isPlus = Boolean(session.user.is_premium) || String(session.user.role || '').toLowerCase() === 'admin';
        const FREE_APPS = ['com.instagram.android', 'com.zhiliaoapp.musically', 'com.google.android.youtube'];

        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS focus_sessions (
             id TEXT PRIMARY KEY,
             user_id TEXT NOT NULL,
             duration_min INTEGER NOT NULL,
             blocked_apps_json TEXT NOT NULL,
             started_at_ms INTEGER NOT NULL,
             ends_at_ms INTEGER NOT NULL,
             status TEXT NOT NULL DEFAULT 'active',
             broken_app TEXT NOT NULL DEFAULT '',
             completed_at_ms INTEGER,
             reward_xp INTEGER NOT NULL DEFAULT 0,
             created_at TEXT
           )`
        ).run();

        const computeStats = async () => {
          const agg = await env.DB.prepare(
            `SELECT COUNT(*) AS cnt, COALESCE(SUM(duration_min), 0) AS mins, COALESCE(SUM(reward_xp), 0) AS xp
             FROM focus_sessions WHERE user_id = ? AND status = 'completed'`
          ).bind(userId).first();
          const { results: dayRows } = await env.DB.prepare(
            `SELECT DISTINCT substr(created_at, 1, 10) AS d
             FROM focus_sessions WHERE user_id = ? AND status = 'completed'
             ORDER BY d DESC LIMIT 60`
          ).bind(userId).all();
          const daySet = new Set((dayRows || []).map((r) => String(r.d || '')));
          let streak = 0;
          const cursor = new Date();
          for (let i = 0; i < 60; i++) {
            const iso = cursor.toISOString().slice(0, 10);
            if (daySet.has(iso)) {
              streak++;
            } else if (i === 0) {
              // Allow streak from yesterday if today not finished yet
            } else {
              break;
            }
            cursor.setUTCDate(cursor.getUTCDate() - 1);
          }
          return {
            completed_count: Number(agg?.cnt || 0),
            total_minutes: Number(agg?.mins || 0),
            total_xp: Number(agg?.xp || 0),
            streak,
          };
        };

        if (path === '/v1/focus/summary' && request.method === 'GET') {
          const active = await env.DB.prepare(
            `SELECT id, duration_min, blocked_apps_json, started_at_ms, ends_at_ms, status
             FROM focus_sessions WHERE user_id = ? AND status = 'active'
             ORDER BY started_at_ms DESC LIMIT 1`
          ).bind(userId).first();
          const { results: recent } = await env.DB.prepare(
            `SELECT id, duration_min, status, broken_app, reward_xp, created_at
             FROM focus_sessions WHERE user_id = ?
             ORDER BY started_at_ms DESC LIMIT 15`
          ).bind(userId).all();
          const stats = await computeStats();
          return json({
            ok: true,
            server_now_ms: Date.now(),
            is_plus: isPlus,
            standard_apps: FREE_APPS,
            active_session: active ? {
              session_id: active.id,
              duration_min: Number(active.duration_min),
              blocked_apps: JSON.parse(active.blocked_apps_json || '[]'),
              started_at_ms: Number(active.started_at_ms),
              ends_at_ms: Number(active.ends_at_ms),
              status: active.status,
            } : null,
            stats,
            recent: recent || [],
          });
        }

        if (path === '/v1/focus/start' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          let durationMin = Math.round(Number(body?.duration_min || 15));
          let blockedApps = FREE_APPS;
          if (isPlus) {
            durationMin = Math.max(5, Math.min(180, durationMin || 25));
            if (Array.isArray(body?.blocked_apps) && body.blocked_apps.length > 0) {
              const cleaned = body.blocked_apps
                .map((s) => String(s || '').trim().toLowerCase())
                .filter((s) => /^[a-z0-9._]{3,120}$/.test(s))
                .slice(0, 20);
              if (cleaned.length > 0) blockedApps = Array.from(new Set(cleaned));
            }
          } else {
            // Free tier strictly server-enforced: fixed durations & standard apps only
            if (durationMin !== 15 && durationMin !== 25) durationMin = 15;
            blockedApps = FREE_APPS;
          }

          const nowMs = Date.now();
          const endsMs = nowMs + durationMin * 60_000;
          const id = `fc_${nowMs.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

          await env.DB.prepare(
            `UPDATE focus_sessions SET status = 'broken', broken_app = 'replaced'
             WHERE user_id = ? AND status = 'active'`
          ).bind(userId).run();

          await env.DB.prepare(
            `INSERT INTO focus_sessions
               (id, user_id, duration_min, blocked_apps_json, started_at_ms, ends_at_ms, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, 'active', ?)`
          ).bind(id, userId, durationMin, JSON.stringify(blockedApps), nowMs, endsMs, new Date(nowMs).toISOString()).run();

          return json({
            ok: true,
            session_id: id,
            duration_min: durationMin,
            blocked_apps: blockedApps,
            started_at_ms: nowMs,
            ends_at_ms: endsMs,
            server_now_ms: nowMs,
            is_plus: isPlus,
          }, 201);
        }

        if (path === '/v1/focus/report' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const sessionId = String(body?.session_id || '').trim();
          const action = String(body?.action || '').trim().toLowerCase();
          if (!sessionId) return json({ ok: false, error: 'Missing session_id.' }, 400);

          const row = await env.DB.prepare(
            `SELECT * FROM focus_sessions WHERE id = ? AND user_id = ? LIMIT 1`
          ).bind(sessionId, userId).first();
          if (!row) return json({ ok: false, error: 'Focus session not found.' }, 404);
          if (row.status !== 'active') {
            return json({ ok: true, already_finalized: true, status: row.status, reward_xp: Number(row.reward_xp || 0), stats: await computeStats() });
          }

          if (action === 'break') {
            const brokenApp = String(body?.broken_app || 'app_left').trim().slice(0, 120);
            await env.DB.prepare(
              `UPDATE focus_sessions SET status = 'broken', broken_app = ? WHERE id = ? AND user_id = ?`
            ).bind(brokenApp, sessionId, userId).run();
            return json({ ok: true, status: 'broken', broken_app: brokenApp, reward_xp: 0, stats: await computeStats() });
          }

          if (action === 'complete') {
            const nowMs = Date.now();
            const endsMs = Number(row.ends_at_ms || 0);
            // Server clock enforcement (5s network grace). Rejects spoofed early completions!
            if (nowMs < endsMs - 5_000) {
              const remainSec = Math.ceil((endsMs - nowMs) / 1000);
              return json({
                ok: false,
                error: `Focus session not finished yet (${remainSec}s left on server clock).`,
                server_now_ms: nowMs,
                ends_at_ms: endsMs,
              }, 409);
            }
            const mins = Number(row.duration_min || 15);
            const rewardXp = Math.min(400, mins * 2 + (mins >= 45 ? 25 : 0));
            await env.DB.prepare(
              `UPDATE focus_sessions SET status = 'completed', completed_at_ms = ?, reward_xp = ?
               WHERE id = ? AND user_id = ? AND status = 'active'`
            ).bind(nowMs, rewardXp, sessionId, userId).run();
            return json({
              ok: true,
              status: 'completed',
              reward_xp: rewardXp,
              stats: await computeStats(),
            });
          }

          return json({ ok: false, error: 'Invalid action.' }, 400);
        }
      }

      const chatMsgMatch = path.match(/^\/v1\/chats\/([a-z0-9_:-]+)\/messages$/i);
      if (chatMsgMatch) {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const roomId = chatMsgMatch[1].toLowerCase();
        const dmParts = parseDmParticipants(roomId);
        const isDm = dmParts !== null;
        if (isDm && !dmParts.includes(String(session.user.id).toLowerCase())) {
          return json({ ok: false, error: 'Forbidden' }, 403);
        }

        if (request.method === 'GET') {
          const afterParam = String(url.searchParams.get('after') || '').trim();
          let afterIso = '';
          if (afterParam) {
            if (afterParam.startsWith('msg_')) {
              const ref = await env.DB.prepare('SELECT created_at FROM chat_messages WHERE id = ? LIMIT 1').bind(afterParam).first();
              afterIso = String(ref?.created_at || '');
            } else {
              afterIso = afterParam;
            }
          }
          const stmt = isDm
            ? (afterIso
                ? env.DB.prepare(
                    `SELECT id, room, sender_id, sender_name, text, created_at
                     FROM chat_messages
                     WHERE room = ? AND created_at > ?
                     ORDER BY created_at ASC
                     LIMIT 200`
                  ).bind(roomId, afterIso)
                : env.DB.prepare(
                    `SELECT id, room, sender_id, sender_name, text, created_at
                     FROM chat_messages
                     WHERE room = ?
                     ORDER BY created_at ASC
                     LIMIT 200`
                  ).bind(roomId))
            : (afterIso
                ? env.DB.prepare(
                    `SELECT id, room, sender_id, sender_name, text, created_at
                     FROM chat_messages
                     WHERE room = ? AND owner_user_id = ? AND created_at > ?
                     ORDER BY created_at ASC
                     LIMIT 200`
                  ).bind(roomId, session.user.id, afterIso)
                : env.DB.prepare(
                    `SELECT id, room, sender_id, sender_name, text, created_at
                     FROM chat_messages
                     WHERE room = ? AND owner_user_id = ?
                     ORDER BY created_at ASC
                     LIMIT 200`
                  ).bind(roomId, session.user.id));
          const { results } = await stmt.all();
          const messages = (results || []).map((m) => ({
            ...m,
            is_mine: String(m.sender_id || '').toLowerCase() === String(session.user.id).toLowerCase(),
          }));
          return json({ ok: true, room: roomId, messages });
        }

        if (request.method === 'POST') {
          const body = await request.json().catch(() => null);
          const rawText = String(body?.text || '').trim().slice(0, 2000);
          const canCustomEmoji = Boolean(session.user.is_premium) || session.user.role === 'admin';
          const text = (canCustomEmoji ? rawText : rawText.replace(/\[ce:[a-z0-9_]+\]/gi, '')).trim();
          if (!text) return json({ ok: false, error: 'Empty message' }, 400);
          const msg = {
            id: `msg_${randomHex(8)}`,
            room: roomId,
            sender_id: session.user.id,
            sender_name: session.user.name,
            is_mine: true,
            text,
            created_at: nowIso(),
          };
          const ownerKey = isDm ? roomId : session.user.id;
          await env.DB.prepare(
            `INSERT INTO chat_messages (id, room, owner_user_id, sender_id, sender_name, text, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).bind(msg.id, roomId, ownerKey, msg.sender_id, msg.sender_name, msg.text, msg.created_at).run();

          let replyMsg = null;
          if (!isDm) {
            const replyText = await generateBotReply(env, roomId, text);
            if (replyText) {
              const roomMeta = DEFAULT_ROOMS.find((r) => r.id === roomId);
              replyMsg = {
                id: `msg_${randomHex(8)}`,
                room: roomId,
                sender_id: `bot_${roomId}`,
                sender_name: roomMeta?.title || 'Article Assistant',
                is_mine: false,
                text: replyText,
                created_at: nowIso(),
              };
              await env.DB.prepare(
                `INSERT INTO chat_messages (id, room, owner_user_id, sender_id, sender_name, text, created_at)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`
              ).bind(replyMsg.id, roomId, session.user.id, replyMsg.sender_id, replyMsg.sender_name, replyMsg.text, replyMsg.created_at).run();
            }
          }
          return json({ ok: true, message: msg, reply: replyMsg }, 201);
        }
      }

      // ── Edit existing chat message (PATCH /v1/chats/:room/messages/:msgId) ─
      const chatEditMatch = path.match(/^\/v1\/chats\/([a-z0-9_:-]+)\/messages\/([a-z0-9_:-]+)$/i);
      if (chatEditMatch && request.method === 'PATCH') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const roomId = chatEditMatch[1].toLowerCase();
        const msgId = chatEditMatch[2];
        const dmParts = parseDmParticipants(roomId);
        if (dmParts && !dmParts.includes(String(session.user.id).toLowerCase())) {
          return json({ ok: false, error: 'Forbidden' }, 403);
        }
        const existing = await env.DB.prepare(
          'SELECT id, room, sender_id, sender_name, text, created_at FROM chat_messages WHERE id = ? AND room = ?'
        ).bind(msgId, roomId).first();
        if (!existing) return json({ ok: false, error: 'Message not found' }, 404);
        if (String(existing.sender_id || '').toLowerCase() !== String(session.user.id).toLowerCase()) {
          return json({ ok: false, error: 'You can only edit your own messages' }, 403);
        }
        const body = await request.json().catch(() => null);
        const newText = String(body?.text || '').trim().slice(0, 2000);
        if (!newText) return json({ ok: false, error: 'Empty message' }, 400);
        await env.DB.prepare(
          'UPDATE chat_messages SET text = ? WHERE id = ? AND room = ?'
        ).bind(newText, msgId, roomId).run();
        return json({
          ok: true,
          message: {
            ...existing,
            text: newText,
            is_mine: true,
            edited: true,
          },
        });
      }

      // ── Global Search (Users, Messages, Articles, Media) ────────────────
      if (path === '/v1/search' && request.method === 'GET') {
        const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
        if (q.length < 2) return json({ ok: true, query: q, users: [], messages: [], articles: [], media: [] });
        const like = `%${q}%`;

        // 1. Public users matching name or @username
        const unameQ = q.replace(/^@+/, '');
        const { results: uRows } = await env.DB.prepare(
          `SELECT id, name, username, avatar_url, bio, verified, created_at
           FROM users
           WHERE lower(name) LIKE ? OR lower(username) LIKE ?
           LIMIT 10`
        ).bind(like, `%${unameQ}%`).all();

        // 2. Private chat messages (strictly scoped to signed-in user)
        let messages = [];
        const session = await getSessionUser(request, env);
        if (session) {
          const uidLower = String(session.user.id).toLowerCase();
          const { results: mRows } = await env.DB.prepare(
            `SELECT id, room, sender_name, text, created_at
             FROM chat_messages
             WHERE (owner_user_id = ? OR (room LIKE 'dm_%' AND (lower(room) LIKE ? OR lower(room) LIKE ?)))
               AND lower(text) LIKE ?
             ORDER BY created_at DESC
             LIMIT 15`
          ).bind(session.user.id, `dm_${uidLower}--%`, `%--${uidLower}`, like).all();
          messages = mRows || [];
        }

        // 3. Articles & Media
        const allArticles = await readCollection(env, 'articles', 200);
        const articles = allArticles.filter((a) =>
          String(a.title || '').toLowerCase().includes(q) ||
          String(a.excerpt || a.summary || '').toLowerCase().includes(q)
        ).slice(0, 10);

        const allMedia = await listCombinedMedia(env);
        const media = allMedia.filter((m) =>
          String(m.title || '').toLowerCase().includes(q) ||
          String(m.description || '').toLowerCase().includes(q)
        ).slice(0, 10);

        return json({
          ok: true,
          query: q,
          users: (uRows || []).map(publicUser),
          messages,
          articles,
          media,
        });
      }

      // ── Public Content Endpoints ────────────────────────────────────────
      if (path === '/v1/meta') {
        return json({ ok: true, counts: await getCounts(env) }, 200, 30);
      }

      if (path === '/v1/app-config') {
        const row = await env.DB.prepare("SELECT value_json FROM app_config WHERE key = 'default'").first();
        const parsed = row ? JSON.parse(row.value_json) : {};
        const cfg = {
          update: {
            latest_version_code: Number(parsed?.update?.latest_version_code || 32),
            latest_version_name: String(parsed?.update?.latest_version_name || '3.0.0'),
            force: Boolean(parsed?.update?.force),
            notes: String(parsed?.update?.notes || ''),
            apk_url: String(parsed?.update?.apk_url || 'https://uzarticle.online'),
            sha256: String(parsed?.update?.sha256 || '').trim().toLowerCase(),
          },
          flags: {
            game_enabled: parsed?.flags?.game_enabled !== false,
            pdf_enabled: parsed?.flags?.pdf_enabled !== false,
            media_enabled: parsed?.flags?.media_enabled !== false,
            wallet_enabled: parsed?.flags?.wallet_enabled !== false,
            chat_enabled: parsed?.flags?.chat_enabled !== false,
            maintenance_mode: Boolean(parsed?.flags?.maintenance_mode),
          },
          announcement: {
            enabled: Boolean(parsed?.announcement?.enabled),
            title: String(parsed?.announcement?.title || ''),
            body: String(parsed?.announcement?.body || ''),
          },
          links: {
            telegram: String(parsed?.links?.telegram || 'https://t.me/UzArticleOnline'),
            support: String(parsed?.links?.support || 'help@uzarticle.online'),
          },
        };
        return json({ ok: true, config: cfg }, 200, 60);
      }

      if (path === '/v1/admin/config' && request.method === 'POST') {
        const adminSess = await requireAdminSession(request, env);
        if (!adminSess) return json({ ok: false, error: 'Admin session expired or unauthorized' }, 401);
        const body = await request.json().catch(() => null);
        if (!body || typeof body !== 'object') return json({ ok: false, error: 'Invalid JSON' }, 400);
        const existingRow = await env.DB.prepare("SELECT value_json FROM app_config WHERE key = 'default'").first();
        const prev = existingRow ? JSON.parse(existingRow.value_json) : {};
        const merged = {
          update: { ...(prev.update || {}), ...(body.update || {}) },
          flags: { ...(prev.flags || {}), ...(body.flags || {}) },
          announcement: { ...(prev.announcement || {}), ...(body.announcement || {}) },
          links: { ...(prev.links || {}), ...(body.links || {}) },
        };
        await env.DB.prepare(
          "INSERT INTO app_config (key, value_json, updated_at) VALUES ('default', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at"
        ).bind(JSON.stringify(merged), nowIso()).run();
        return json({ ok: true, config: merged });
      }

      if (path === '/v1/snapshot') {
        await ensureSeedContent(env);
        await ensureSeedListeningSpeaking(env);
        const [counts, articles, grammar, listening, speaking, media, playlists, shop, stats] = await Promise.all([
          getCounts(env),
          readCollection(env, 'articles'),
          readCollection(env, 'grammar'),
          readCollection(env, 'listening'),
          readCollection(env, 'speaking'),
          listCombinedMedia(env),
          readCollection(env, 'playlists'),
          readCollection(env, 'shop'),
          readCollection(env, 'stats'),
        ]);
        return json({ ok: true, counts, articles, grammar, listening, speaking, media, playlists, shop, stats }, 200, 60);
      }

      if (path === '/v1/articles') { await ensureSeedContent(env); return json({ ok: true, items: await readCollection(env, 'articles') }, 200, 60); }
      const artMatch = path.match(/^\/v1\/articles\/([^/]+)$/);
      if (artMatch) {
        const key = decodeURIComponent(artMatch[1]);
        const row = await env.DB.prepare(
          'SELECT payload_json FROM content_items WHERE collection = ? AND (slug = ? OR item_id = ?) LIMIT 1'
        ).bind('articles', key, key).first();
        if (!row) return json({ ok: false, error: 'Not found' }, 404);
        return json({ ok: true, item: JSON.parse(row.payload_json) }, 200, 60);
      }

      if (path === '/v1/grammar') { await ensureSeedContent(env); return json({ ok: true, items: await readCollection(env, 'grammar') }, 200, 60); }
      if (path === '/v1/listening') { await ensureSeedListeningSpeaking(env); return json({ ok: true, items: await readCollection(env, 'listening') }, 200, 60); }
      if (path === '/v1/speaking') { await ensureSeedListeningSpeaking(env); return json({ ok: true, items: await readCollection(env, 'speaking') }, 200, 60); }
      if (path === '/v1/media') {
        const items = await listCombinedMedia(env);
        return json({ ok: true, items, playlists: await readCollection(env, 'playlists'), r2_bound: Boolean(env.MEDIA_R2) }, 200, 30);
      }

      if (path === '/v1/r2/list') {
        if (!env.MEDIA_R2 || typeof env.MEDIA_R2.list !== 'function') {
          return json({ ok: false, r2_bound: false, error: 'MEDIA_R2 bucket binding not attached yet' }, 200);
        }
        const baseUrl = String(env.MEDIA_BASE_URL || 'https://media.uzarticle.online').trim();
        const listed = await env.MEDIA_R2.list({ limit: 500 });
        const objects = (listed.objects || []).map((o) => r2KeyToMediaItem(o, baseUrl));
        return json({ ok: true, r2_bound: true, count: objects.length, items: objects }, 200, 30);
      }

      // Account Deletion endpoint (password-verified when password supplied)
      if (path === '/v1/me' && request.method === 'DELETE') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const body = await request.json().catch(() => ({}));
        const suppliedPw = String(body?.password || '');
        const uRow = await env.DB.prepare(
          'SELECT pass_hash, salt FROM users WHERE id = ? LIMIT 1'
        ).bind(session.user.id).first();
        if (uRow && uRow.pass_hash && suppliedPw) {
          const computed = await hashPassword(suppliedPw, uRow.salt);
          if (!timingSafeEqual(computed, uRow.pass_hash)) {
            return json({ ok: false, error: 'Incorrect password.' }, 403);
          }
        } else if (uRow && uRow.pass_hash && !suppliedPw) {
          return json({ ok: false, error: 'Password is required to delete your account.' }, 400);
        }
        await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(session.user.id).run();
        await env.DB.prepare('DELETE FROM user_actions WHERE user_id = ?').bind(session.user.id).run();
        await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(session.user.id).run();
        return json({ ok: true, deleted: true });
      }

      const medMatch = path.match(/^\/v1\/media\/([^/]+)$/);
      if (medMatch) {
        const id = decodeURIComponent(medMatch[1]);
        const row = await env.DB.prepare(
          'SELECT payload_json FROM content_items WHERE collection = ? AND (item_id = ? OR slug = ?) LIMIT 1'
        ).bind('media', id, id).first();
        if (!row) return json({ ok: false, error: 'Not found' }, 404);
        return json({ ok: true, item: JSON.parse(row.payload_json) }, 200, 60);
      }

      if (path === '/.well-known/assetlinks.json') {
        const fp = String(env.APP_LINK_SHA256 || '5F:3D:F6:0C:7E:8D:A1:54:41:71:DA:A6:2E:D9:98:33:83:F6:40:55:2A:61:54:69:32:5F:7A:A7:0C:68:27:8E');
        return json([
          {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: {
              namespace: 'android_app',
              package_name: 'online.uzarticle.edu',
              sha256_cert_fingerprints: [fp],
            },
          },
        ], 200, 3600);
      }

      if (path === '/v1/translate' || path === '/api/translate') {
        return await handleTranslate(request, env, json);
      }

      if (path.startsWith('/v1/word-chain') || path.startsWith('/w/')) {
        const wcRes = await handleWordChain(request, env, path, json, getSessionUser);
        if (wcRes) return wcRes;
      }

      if (path === '/v1/shop') return json({ ok: true, items: await readCollection(env, 'shop') }, 200, 60);
      if (path === '/v1/stats') return json({ ok: true, stats: await readCollection(env, 'stats') }, 200, 60);

      return json({ ok: false, error: 'Not found' }, 404);
    } catch (err) {
      return json({ ok: false, error: String(err?.message || err) }, 500);
    }
  },
};
