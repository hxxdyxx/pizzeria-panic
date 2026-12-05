const { sign } = require('./session.js');

const KV_URL = process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN;
// Bump SEASON with every big gameplay update: the board starts fresh and the old
// season's scores stay in Redis under their own key (season 1 was 'ppp_leaderboard').
const SEASON = 6;
const KEY = SEASON === 1 ? 'ppp_leaderboard' : `ppp_leaderboard:s${SEASON}`;
const MAX_SCORE = 100000;
const KEEP = 50;

// A run needs to spend real time on screen to earn points -- the fastest
// realistic pace (max combo multiplier, fastest spawn rate late-game) is
// roughly one scored point per ~0.12s. Anything faster than that for the
// claimed score is not a real run. Generous on purpose: this is meant to
// stop trivial spoofed POSTs, not to police legitimate skilled play.
const MIN_MS_PER_POINT = 120;
const MAX_TOKEN_AGE_MS = 2 * 60 * 60 * 1000; // a session can't be replayed hours later

function validSession(ts, sig, score) {
  if (!ts || !sig) return false;
  if (sign(ts) !== sig) return false;
  const elapsed = Date.now() - ts;
  if (elapsed < 0 || elapsed > MAX_TOKEN_AGE_MS) return false;
  if (elapsed < score * MIN_MS_PER_POINT) return false;
  return true;
}

async function redis(...args) {
  const path = args.map(a => encodeURIComponent(a)).join('/');
  const r = await fetch(`${KV_URL}/${path}`, { headers: { Authorization: `Bearer ${KV_TOKEN}` } });
  if (!r.ok) throw new Error('redis error ' + r.status);
  const data = await r.json();
  return data.result;
}

function parseEntries(raw) {
  const entries = [];
  for (let i = 0; i < raw.length; i += 2) {
    const [initials, ts] = String(raw[i]).split('|');
    entries.push({ initials, date: Number(ts) || 0, score: Number(raw[i + 1]) });
  }
  return entries;
}

// Daily Challenge board: one key per UTC day, kept for 3 days.
const dailyKey = () => `ppp_daily:${new Date().toISOString().slice(0, 10)}`;

// Weekly board: one key per ISO week (Mon–Sun UTC), kept for 8 days.
function weeklyKey() {
  const d = new Date();
  // ISO week: Thu defines the year; shift to Mon-based week number
  const thu = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 3 - ((d.getUTCDay() + 6) % 7)));
  const yearStart = new Date(Date.UTC(thu.getUTCFullYear(), 0, 4));
  const w = 1 + Math.round(((thu - yearStart) / 86400000 - 3 + ((yearStart.getUTCDay() + 6) % 7)) / 7);
  return `ppp_weekly:${thu.getUTCFullYear()}-W${String(w).padStart(2, '0')}`;
}

async function topTen(key) {
  const raw = await redis('zrange', key, '0', '9', 'REV', 'WITHSCORES');
  return parseEntries(raw || []);
}

module.exports = async (req, res) => {
  if (!KV_URL || !KV_TOKEN) {
    res.status(503).json({ error: 'leaderboard storage not configured' });
    return;
  }
  try {
    if (req.method === 'GET') {
      const board = (req.query && req.query.board) || 'all';
      res.setHeader('Cache-Control', 'public, s-maxage=5, stale-while-revalidate=30');
      const key = board === 'daily' ? dailyKey() : board === 'weekly' ? weeklyKey() : KEY;
      res.status(200).json(await topTen(key));
      return;
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const score = Number(body.score);
      if (!Number.isFinite(score) || !Number.isInteger(score) || score < 0 || score > MAX_SCORE) {
        res.status(400).json({ error: 'invalid score' });
        return;
      }
      if (!validSession(Number(body.ts), String(body.sig || ''), score)) {
        res.status(400).json({ error: 'invalid or expired play session' });
        return;
      }
      const initials = String(body.initials || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'AAA';
      const member = `${initials}|${Date.now()}|${Math.random().toString(36).slice(2, 8)}`;
      const isDaily = body.board === 'daily';
      const key = isDaily ? dailyKey() : KEY;
      await redis('zadd', key, String(score), member);
      await redis('zremrangebyrank', key, '0', String(-(KEEP + 1)));
      if (isDaily) {
        await redis('expire', key, String(3 * 86400));
      } else {
        // All-time runs also count on the weekly board
        const wk = weeklyKey();
        await redis('zadd', wk, String(score), member);
        await redis('zremrangebyrank', wk, '0', String(-(KEEP + 1)));
        await redis('expire', wk, String(8 * 86400));
      }
      res.status(200).json(await topTen(key));
      return;
    }
    if (req.method === 'DELETE') {
      // Server-to-server only, same shared-secret pattern as chef-link.js's
      // GET -- never exposed to the browser. Wipes the whole board, so it's
      // gated behind its own key rather than reusing PPP_BRIDGE_KEY.
      const expectedKey = process.env.PPP_ADMIN_KEY;
      if (!expectedKey || req.headers['x-admin-key'] !== expectedKey) {
        res.status(401).json({ error: 'unauthorized' });
        return;
      }
      await redis('del', KEY);
      res.status(200).json({ ok: true });
      return;
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    res.status(500).json({ error: 'leaderboard error' });
  }
};
