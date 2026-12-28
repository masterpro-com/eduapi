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

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Sync-Secret',
};

function json(data, status = 200, cacheSec = 0) {
  const headers = {
    ...CORS_HEADERS,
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
  const row = await env.DB.prepare(
    `SELECT u.id, u.name, u.username, u.email, u.phone, u.avatar_url, u.bio, u.verified, u.role, u.created_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?
     LIMIT 1`
  ).bind(token).first();
  if (!row) return null;
  return { token, user: row };
}

async function readCollection(env, collection, limit = 500) {
  const { results } = await env.DB.prepare(
    'SELECT payload_json FROM content_items WHERE collection = ? ORDER BY updated_at DESC LIMIT ?'
  ).bind(collection, limit).all();
  return (results || []).map((r) => {
    try { return JSON.parse(r.payload_json); } catch { return null; }
  }).filter(Boolean);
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
    const apiKey = String(env.GEMINI_API_KEY || '').trim();
    if (apiKey) {
      try {
        const resp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: 'You are UzFPS AI, a concise, encouraging English and IELTS tutor inside the Article Edu Android app. Reply clearly in 2-5 short sentences.' }] },
              contents: [{ parts: [{ text: clean }] }],
            }),
          }
        );
        if (resp.ok) {
          const data = await resp.json();
          const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (txt && txt.trim()) return txt.trim().slice(0, 1800);
        }
      } catch {
        // fall through to built-in reply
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
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const url = `${baseUrl.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
  return {
    id: `r2_${key}`,
    title: cleanTitle || key,
    description: `R2 ${type.toUpperCase()} • ${Math.max(1, Math.round((obj.size || 0) / 1024))} KB`,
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

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    try {
      // ── Health ──────────────────────────────────────────────────────────
      if (path === '/' || path === '/v1/health') {
        const counts = await getCounts(env);
        return json({
          ok: true,
          service: 'eduapi.uzarticle.online',
          version: '1.4.0-d1',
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
        const username = rawUsername ? normalizeUsername(rawUsername) : '';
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
          row = await env.DB.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').bind(identifier).first();
        } else {
          const uname = normalizeUsername(identifier);
          row = await env.DB.prepare('SELECT * FROM users WHERE lower(username) = ? LIMIT 1').bind(uname).first();
        }

        if (!row || !row.salt || !row.pass_hash) {
          return json({ ok: false, error: 'Invalid email or password' }, 401);
        }
        const computed = await hashPassword(password, row.salt);
        if (!timingSafeEqual(computed, row.pass_hash)) {
          return json({ ok: false, error: 'Invalid email or password' }, 401);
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
      if (path === '/v1/me') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);

        if (request.method === 'GET') {
          return json({ ok: true, user: selfUser(session.user) });
        }

        if (request.method === 'PATCH' || request.method === 'PUT') {
          const body = await request.json().catch(() => null);
          const nameRaw = body?.name !== undefined ? body.name : body?.display_name;
          const name = nameRaw !== undefined ? String(nameRaw).trim().slice(0, 80) : session.user.name;
          const username = body?.username !== undefined ? normalizeUsername(body.username) : session.user.username;
          const bio = body?.bio !== undefined ? String(body.bio).trim().slice(0, 300) : session.user.bio;
          const phone = body?.phone !== undefined ? String(body.phone).trim().slice(0, 32) : session.user.phone;
          const avatarUrl = body?.avatar_url !== undefined ? sanitizeAvatarUrl(body.avatar_url) : session.user.avatar_url;

          if (!name) return json({ ok: false, error: 'Name cannot be empty' }, 400);
          if (username && !isValidUsername(username)) {
            return json({ ok: false, error: 'Username must be 3-24 characters (a-z, 0-9, _)' }, 400);
          }
          if (username && username !== (session.user.username || '').toLowerCase()) {
            const dup = await env.DB.prepare(
              'SELECT id FROM users WHERE lower(username) = ? AND id <> ?'
            ).bind(username, session.user.id).first();
            if (dup) return json({ ok: false, error: 'This username is already taken' }, 409);
          }

          await env.DB.prepare(
            `UPDATE users SET name = ?, username = ?, bio = ?, phone = ?, avatar_url = ?, updated_at = ?
             WHERE id = ?`
          ).bind(name, username, bio, phone, avatarUrl, nowIso(), session.user.id).run();

          const updated = await env.DB.prepare(
            'SELECT id, name, username, email, phone, avatar_url, bio, verified, role, created_at FROM users WHERE id = ?'
          ).bind(session.user.id).first();
          return json({ ok: true, user: selfUser(updated) });
        }
      }

      // ── Public Profile (/v1/users/:handle) ──────────────────────────────
      const userMatch = path.match(/^\/v1\/users\/([^/]+)$/);
      if (userMatch && request.method === 'GET') {
        const rawHandle = decodeURIComponent(userMatch[1]).trim();
        const uname = normalizeUsername(rawHandle);
        const row = await env.DB.prepare(
          `SELECT id, name, username, avatar_url, bio, verified, created_at
           FROM users
           WHERE lower(username) = ? OR id = ? OR lower(name) = ?
           LIMIT 1`
        ).bind(uname, rawHandle, rawHandle.toLowerCase()).first();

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

        const profile = row
          ? publicUser(row)
          : {
              id: `creator_${uname || 'unknown'}`,
              name: rawHandle,
              username: uname,
              avatar_url: '',
              bio: 'Article contributor',
              verified: false,
              created_at: '',
            };

        return json({
          ok: true,
          profile,
          stats: {
            media_count: authored.length,
            views_count: authored.reduce((acc, m) => acc + Number(m.views || 0), 0),
          },
          media: authored,
        }, 200, 30);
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

      // ── 24/7 Edge Chat ──────────────────────────────────────────────────
      if (path === '/v1/chats' && request.method === 'GET') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const rooms = await Promise.all(
          DEFAULT_ROOMS.map(async (room) => {
            const cntRow = await env.DB.prepare(
              'SELECT COUNT(*) AS cnt FROM chat_messages WHERE room = ? AND owner_user_id = ?'
            ).bind(room.id, session.user.id).first();
            const last = await env.DB.prepare(
              'SELECT text, created_at FROM chat_messages WHERE room = ? AND owner_user_id = ? ORDER BY created_at DESC LIMIT 1'
            ).bind(room.id, session.user.id).first();
            return {
              ...room,
              message_count: Number(cntRow?.cnt || 0),
              last_message: last?.text || '',
              last_at: last?.created_at || '',
            };
          })
        );
        return json({ ok: true, rooms });
      }

      const chatMsgMatch = path.match(/^\/v1\/chats\/([a-z0-9_:-]+)\/messages$/i);
      if (chatMsgMatch) {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
        const roomId = chatMsgMatch[1].toLowerCase();

        if (request.method === 'GET') {
          const { results } = await env.DB.prepare(
            `SELECT id, room, sender_id, sender_name, text, created_at
             FROM chat_messages
             WHERE room = ? AND owner_user_id = ?
             ORDER BY created_at ASC
             LIMIT 200`
          ).bind(roomId, session.user.id).all();
          return json({ ok: true, room: roomId, messages: results || [] });
        }

        if (request.method === 'POST') {
          const body = await request.json().catch(() => null);
          const text = String(body?.text || '').trim().slice(0, 2000);
          if (!text) return json({ ok: false, error: 'Empty message' }, 400);
          const msg = {
            id: `msg_${randomHex(8)}`,
            room: roomId,
            sender_id: session.user.id,
            sender_name: session.user.name,
            text,
            created_at: nowIso(),
          };
          await env.DB.prepare(
            `INSERT INTO chat_messages (id, room, owner_user_id, sender_id, sender_name, text, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).bind(msg.id, roomId, session.user.id, msg.sender_id, msg.sender_name, msg.text, msg.created_at).run();

          let replyMsg = null;
          const replyText = await generateBotReply(env, roomId, text);
          if (replyText) {
            const roomMeta = DEFAULT_ROOMS.find((r) => r.id === roomId);
            replyMsg = {
              id: `msg_${randomHex(8)}`,
              room: roomId,
              sender_id: `bot_${roomId}`,
              sender_name: roomMeta?.title || 'Article Assistant',
              text: replyText,
              created_at: nowIso(),
            };
            await env.DB.prepare(
              `INSERT INTO chat_messages (id, room, owner_user_id, sender_id, sender_name, text, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            ).bind(replyMsg.id, roomId, session.user.id, replyMsg.sender_id, replyMsg.sender_name, replyMsg.text, replyMsg.created_at).run();
          }
          return json({ ok: true, message: msg, reply: replyMsg }, 201);
        }
      }

      // ── Public Content Endpoints ────────────────────────────────────────
      if (path === '/v1/meta') {
        return json({ ok: true, counts: await getCounts(env) }, 200, 30);
      }

      if (path === '/v1/app-config') {
        const row = await env.DB.prepare("SELECT value_json FROM app_config WHERE key = 'default'").first();
        const cfg = row ? JSON.parse(row.value_json) : {
          update: { latest_version_code: 14, latest_version_name: '1.1.0', force: false, notes: '', apk_url: 'https://uzarticle.online' },
          links: { telegram: 'https://t.me/UzArticleOnline', support: 'help@uzarticle.online' },
        };
        return json({ ok: true, config: cfg }, 200, 60);
      }

      if (path === '/v1/snapshot') {
        const [counts, articles, grammar, listening, media, playlists, shop, stats] = await Promise.all([
          getCounts(env),
          readCollection(env, 'articles'),
          readCollection(env, 'grammar'),
          readCollection(env, 'listening'),
          listCombinedMedia(env),
          readCollection(env, 'playlists'),
          readCollection(env, 'shop'),
          readCollection(env, 'stats'),
        ]);
        return json({ ok: true, counts, articles, grammar, listening, media, playlists, shop, stats }, 200, 60);
      }

      if (path === '/v1/articles') return json({ ok: true, items: await readCollection(env, 'articles') }, 200, 60);
      const artMatch = path.match(/^\/v1\/articles\/([^/]+)$/);
      if (artMatch) {
        const key = decodeURIComponent(artMatch[1]);
        const row = await env.DB.prepare(
          'SELECT payload_json FROM content_items WHERE collection = ? AND (slug = ? OR item_id = ?) LIMIT 1'
        ).bind('articles', key, key).first();
        if (!row) return json({ ok: false, error: 'Not found' }, 404);
        return json({ ok: true, item: JSON.parse(row.payload_json) }, 200, 60);
      }

      if (path === '/v1/grammar') return json({ ok: true, items: await readCollection(env, 'grammar') }, 200, 60);
      if (path === '/v1/listening') return json({ ok: true, items: await readCollection(env, 'listening') }, 200, 60);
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

      // Account Deletion endpoint (Play Store compliant)
      if (path === '/v1/me' && request.method === 'DELETE') {
        const session = await getSessionUser(request, env);
        if (!session) return json({ ok: false, error: 'Unauthorized' }, 401);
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

      if (path === '/v1/shop') return json({ ok: true, items: await readCollection(env, 'shop') }, 200, 60);
      if (path === '/v1/stats') return json({ ok: true, stats: await readCollection(env, 'stats') }, 200, 60);

      return json({ ok: false, error: 'Not found' }, 404);
    } catch (err) {
      return json({ ok: false, error: String(err?.message || err) }, 500);
    }
  },
};
