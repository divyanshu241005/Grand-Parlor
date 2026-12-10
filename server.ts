import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ImageTask, ThinkingLevel } from '@google/genai';

type AuthProvider = 'gmail' | 'email' | 'instagram' | 'facebook';

interface UserRecord {
  id: string;
  displayName: string;
  primaryProvider: AuthProvider;
  primaryIdentifier: string;
  linkedIds: {
    gmail?: string;
    email?: string;
    instagram?: string;
    facebook?: string;
  };
  passwordSalt: string;
  passwordHash: string;
  equippedEmblemSvg?: string;
  stats: {
    played: number;
    wins: number;
    losses: number;
    draws: number;
    byGame: Record<string, { wins: number; played: number }>;
  };
  createdAt: string;
}

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: number;
}

interface AuthedRequest extends Request {
  user?: UserRecord;
  sessionToken?: string;
}

// In-memory account store (cleanly isolated on server; zero secrets exposed to client)
const usersById = new Map<string, UserRecord>();
const identifierToUserId = new Map<string, string>();
const sessions = new Map<string, SessionRecord>();

function normalizeIdentifier(provider: AuthProvider, raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  if (provider === 'instagram') {
    return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
  }
  return trimmed;
}

function validateIdentifier(provider: AuthProvider, raw: string): string | null {
  const val = raw.trim();
  if (val.length < 3 || val.length > 100) {
    return 'Identifier must be between 3 and 100 characters.';
  }
  if (provider === 'gmail') {
    if (!/^[^\s@]+@gmail\.com$/i.test(val)) {
      return 'Please enter a valid @gmail.com address.';
    }
  } else if (provider === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      return 'Please enter a valid email address.';
    }
  } else if (provider === 'instagram') {
    const clean = val.replace(/^@/, '');
    if (!/^[a-zA-Z0-9._]{2,30}$/.test(clean)) {
      return 'Instagram ID may only contain letters, numbers, periods, and underscores (2–30 chars).';
    }
  } else if (provider === 'facebook') {
    if (!/^[a-zA-Z0-9._@+-]{3,60}$/.test(val)) {
      return 'Please enter a valid Facebook ID, username, or email.';
    }
  } else {
    return 'Unsupported account provider.';
  }
  return null;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const candidate = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function toPublicProfile(u: UserRecord) {
  return {
    id: u.id,
    displayName: u.displayName,
    primaryProvider: u.primaryProvider,
    primaryIdentifier: u.primaryIdentifier,
    linkedIds: u.linkedIds,
    equippedEmblemSvg: u.equippedEmblemSvg ?? null,
    stats: u.stats,
    createdAt: u.createdAt,
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const sess = sessions.get(token);
  if (!sess) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  const user = usersById.get(sess.userId);
  if (!user) {
    sessions.delete(token);
    res.status(401).json({ error: 'Account no longer exists.' });
    return;
  }
  req.user = user;
  req.sessionToken = token;
  next();
}

// Dedicated v1beta Gemini client for Nano Banana 3 layered SVG generation
function createImageBetaClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: 'v1beta',
      timeout: 300_000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// WebSocket Online Multiplayer Matchmaking & Room State
interface ClientMeta {
  ws: WebSocket;
  clientId: string;
  playerName: string;
  gameId: string | null;
  roomId: string | null;
  slot: 1 | 2 | null;
}

interface OnlineRoom {
  roomId: string;
  gameId: string;
  players: { 1: ClientMeta; 2: ClientMeta };
  state: unknown;
  createdAt: number;
}

const VALID_GAME_IDS = new Set([
  'chess',
  'sudoku',
  'monopoly',
  'clue',
  'ludo',
  'checkers',
  'four_in_row',
  'snake_and_ladder',
  'dots_and_boxes',
  'tic_tac_toe',
  'backgammon',
  'chinese_checkers',
  'reversi',
  'nine_mens_morris',
]);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // --- AUTH & ACCOUNT ROUTES ---
  app.post('/api/auth/register', (req, res) => {
    const { provider, identifier, displayName, password } = req.body ?? {};
    if (!['gmail', 'email', 'instagram', 'facebook'].includes(provider)) {
      res.status(400).json({ error: 'Choose Gmail, Other Email, Instagram ID, or Facebook ID.' });
      return;
    }
    const idErr = validateIdentifier(provider, String(identifier ?? ''));
    if (idErr) {
      res.status(400).json({ error: idErr });
      return;
    }
    const cleanName = String(displayName ?? '').trim();
    if (cleanName.length < 2 || cleanName.length > 32) {
      res.status(400).json({ error: 'Display name must be between 2 and 32 characters.' });
      return;
    }
    const pwd = String(password ?? '');
    if (pwd.length < 6 || pwd.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const norm = normalizeIdentifier(provider, String(identifier));
    const lookupKey = `${provider}:${norm}`;
    if (identifierToUserId.has(lookupKey)) {
      res.status(409).json({ error: 'An account with this ID already exists. Sign in instead.' });
      return;
    }

    const userId = crypto.randomUUID();
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPassword(pwd, salt);
    const user: UserRecord = {
      id: userId,
      displayName: cleanName,
      primaryProvider: provider,
      primaryIdentifier: norm,
      linkedIds: { [provider]: norm },
      passwordSalt: salt,
      passwordHash: hash,
      stats: { played: 0, wins: 0, losses: 0, draws: 0, byGame: {} },
      createdAt: new Date().toISOString(),
    };
    usersById.set(userId, user);
    identifierToUserId.set(lookupKey, userId);

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { token, userId, createdAt: Date.now() });

    res.status(201).json({ token, user: toPublicProfile(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { provider, identifier, password } = req.body ?? {};
    if (!['gmail', 'email', 'instagram', 'facebook'].includes(provider)) {
      res.status(400).json({ error: 'Invalid provider selected.' });
      return;
    }
    const idErr = validateIdentifier(provider, String(identifier ?? ''));
    if (idErr) {
      res.status(400).json({ error: idErr });
      return;
    }
    const norm = normalizeIdentifier(provider, String(identifier));
    const userId = identifierToUserId.get(`${provider}:${norm}`);
    if (!userId) {
      res.status(401).json({ error: 'No account found for that ID and provider.' });
      return;
    }
    const user = usersById.get(userId);
    if (!user || !verifyPassword(String(password ?? ''), user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { token, userId, createdAt: Date.now() });
    res.json({ token, user: toPublicProfile(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: toPublicProfile(req.user!) });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    if (req.sessionToken) sessions.delete(req.sessionToken);
    res.json({ ok: true });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const { displayName, linkedIds, equippedEmblemSvg } = req.body ?? {};

    if (typeof displayName === 'string') {
      const clean = displayName.trim();
      if (clean.length < 2 || clean.length > 32) {
        res.status(400).json({ error: 'Display name must be 2–32 characters.' });
        return;
      }
      user.displayName = clean;
    }

    if (linkedIds && typeof linkedIds === 'object') {
      for (const prov of ['gmail', 'email', 'instagram', 'facebook'] as AuthProvider[]) {
        if (linkedIds[prov] === undefined) continue;
        const val = String(linkedIds[prov]).trim();
        const prev = user.linkedIds[prov];
        if (!val) {
          if (prov === user.primaryProvider) {
            res.status(400).json({ error: `Cannot remove your primary ${prov} sign-in ID.` });
            return;
          }
          if (prev) identifierToUserId.delete(`${prov}:${prev}`);
          delete user.linkedIds[prov];
          continue;
        }
        const err = validateIdentifier(prov, val);
        if (err) {
          res.status(400).json({ error: err });
          return;
        }
        const norm = normalizeIdentifier(prov, val);
        const existingOwner = identifierToUserId.get(`${prov}:${norm}`);
        if (existingOwner && existingOwner !== user.id) {
          res.status(409).json({ error: `That ${prov} ID is already linked to another account.` });
          return;
        }
        if (prev && prev !== norm) identifierToUserId.delete(`${prov}:${prev}`);
        user.linkedIds[prov] = norm;
        identifierToUserId.set(`${prov}:${norm}`, user.id);
      }
    }

    if (typeof equippedEmblemSvg === 'string') {
      if (equippedEmblemSvg.length > 150_000) {
        res.status(400).json({ error: 'Emblem SVG exceeds maximum size.' });
        return;
      }
      user.equippedEmblemSvg = equippedEmblemSvg;
    }

    res.json({ user: toPublicProfile(user) });
  });

  app.post('/api/auth/record-match', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const { gameId, outcome } = req.body ?? {};
    if (!VALID_GAME_IDS.has(String(gameId))) {
      res.status(400).json({ error: 'Invalid gameId.' });
      return;
    }
    if (!['win', 'loss', 'draw'].includes(outcome)) {
      res.status(400).json({ error: 'Outcome must be win, loss, or draw.' });
      return;
    }
    user.stats.played += 1;
    if (outcome === 'win') user.stats.wins += 1;
    else if (outcome === 'loss') user.stats.losses += 1;
    else user.stats.draws += 1;
    const g = user.stats.byGame[gameId] ?? { wins: 0, played: 0 };
    g.played += 1;
    if (outcome === 'win') g.wins += 1;
    user.stats.byGame[gameId] = g;
    res.json({ user: toPublicProfile(user) });
  });

  // Permanent account deletion endpoint
  app.delete('/api/auth/account', requireAuth, (req: AuthedRequest, res) => {
    const user = req.user!;
    const { confirmDelete } = req.body ?? {};
    if (confirmDelete !== true) {
      res.status(400).json({ error: 'Account deletion must be explicitly confirmed.' });
      return;
    }

    // Remove all linked identifier mappings
    for (const prov of ['gmail', 'email', 'instagram', 'facebook'] as AuthProvider[]) {
      const val = user.linkedIds[prov];
      if (val) identifierToUserId.delete(`${prov}:${val}`);
    }
    identifierToUserId.delete(`${user.primaryProvider}:${user.primaryIdentifier}`);

    // Revoke all sessions belonging to this user
    for (const [tok, sess] of sessions.entries()) {
      if (sess.userId === user.id) sessions.delete(tok);
    }

    // Delete user record permanently
    usersById.delete(user.id);
    res.json({ deleted: true, message: 'Your account and all linked IDs have been permanently deleted.' });
  });

  // --- NANO BANANA 3 EDITABLE LAYERED SVG GENERATION ROUTE ---
  app.post('/api/layers/generate', async (req, res) => {
    const prompt = String(req.body?.prompt ?? '').trim();
    if (prompt.length < 3 || prompt.length > 300) {
      res.status(400).json({ error: 'Please describe your emblem in 3 to 300 characters.' });
      return;
    }

    const imageBetaAi = createImageBetaClient();
    if (!imageBetaAi) {
      res.status(503).json({
        error:
          'Nano Banana 3 requires a paid Gemini API key. Configure GEMINI_API_KEY in Settings > Secrets to generate new layered SVGs, or edit any of the included layered crests below.',
      });
      return;
    }

    try {
      const response = await imageBetaAi.models.generateContent({
        model: 'gemini-nano-banana-3',
        contents: {
          parts: [
            {
              text: `Create a clean, crisp tabletop gaming player crest / club emblem with separate named SVG <g> layers (background shield, central icon, decorative accents, and a readable <text> title banner): ${prompt}`,
            },
          ],
        },
        config: {
          imageConfig: {
            task: ImageTask.SVG_LAYERING,
            aspectRatio: '1:1',
          },
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
      });

      let svgMarkup: string | null = null;
      let previewDataUrl: string | null = null;

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? '';
          if (mime === 'image/svg+xml') {
            svgMarkup = Buffer.from(part.inlineData.data, 'base64').toString('utf-8');
          } else if (mime.startsWith('image/')) {
            previewDataUrl = `data:${mime};base64,${part.inlineData.data}`;
          }
        }
      }

      if (!svgMarkup) {
        res.status(502).json({
          error: 'Nano Banana 3 did not return an editable SVG layer payload. Please try refining your prompt.',
        });
        return;
      }

      res.json({ svg: svgMarkup, previewDataUrl });
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : 'Failed to generate layered SVG.';
      const lower = raw.toLowerCase();
      if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || lower.includes('quota')) {
        res.status(429).json({
          error:
            'Nano Banana 3 requires a paid Gemini API key (free-tier quota is 0 for this model). Select a billing-enabled key in Settings > Secrets to generate new layered SVGs, or edit any of the starter layered crests below.',
        });
        return;
      }
      if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'Please check or select a valid Gemini API key in Settings > Secrets.',
        });
        return;
      }
      let friendly = 'Failed to generate layered SVG. Please try again in a moment.';
      try {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.error?.message === 'string' && parsed.error.message.length < 220) {
          friendly = parsed.error.message;
        }
      } catch {
        if (raw.length > 0 && raw.length < 220 && !raw.trim().startsWith('{')) {
          friendly = raw;
        }
      }
      res.status(500).json({ error: friendly });
    }
  });

  const server = http.createServer(app);

  // --- REAL-TIME WEBSOCKET MULTIPLAYER SERVER ---
  const wss = new WebSocketServer({ server, path: '/ws' });
  const clients = new Map<WebSocket, ClientMeta>();
  const queues = new Map<string, ClientMeta[]>(); // gameId -> waiting clients
  const rooms = new Map<string, OnlineRoom>();

  function sendJson(ws: WebSocket, payload: unknown) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function broadcastLobbyStats() {
    const queueCounts: Record<string, number> = {};
    for (const [gid, arr] of queues.entries()) {
      const active = arr.filter((c) => c.ws.readyState === WebSocket.OPEN);
      queues.set(gid, active);
      if (active.length > 0) queueCounts[gid] = active.length;
    }
    const payload = {
      type: 'lobby:stats',
      onlinePlayers: clients.size,
      activeMatches: rooms.size,
      queueCounts,
    };
    for (const c of clients.values()) {
      sendJson(c.ws, payload);
    }
  }

  function removeFromQueues(meta: ClientMeta) {
    for (const [gid, arr] of queues.entries()) {
      const filtered = arr.filter((c) => c.clientId !== meta.clientId);
      queues.set(gid, filtered);
    }
    meta.gameId = null;
  }

  function leaveCurrentRoom(meta: ClientMeta, notifyPeer = true) {
    if (!meta.roomId) return;
    const room = rooms.get(meta.roomId);
    if (room) {
      if (notifyPeer) {
        const peer = room.players[1].clientId === meta.clientId ? room.players[2] : room.players[1];
        sendJson(peer.ws, {
          type: 'match:opponent_left',
          roomId: room.roomId,
          message: `${meta.playerName} left the table.`,
        });
        peer.roomId = null;
        peer.slot = null;
      }
      rooms.delete(room.roomId);
    }
    meta.roomId = null;
    meta.slot = null;
  }

  wss.on('connection', (ws) => {
    const meta: ClientMeta = {
      ws,
      clientId: crypto.randomUUID(),
      playerName: `Player-${Math.floor(1000 + Math.random() * 9000)}`,
      gameId: null,
      roomId: null,
      slot: null,
    };
    clients.set(ws, meta);
    sendJson(ws, { type: 'session:ready', clientId: meta.clientId });
    broadcastLobbyStats();

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      const type = String(msg.type ?? '');

      if (type === 'player:identify') {
        const name = String(msg.playerName ?? '').trim().slice(0, 32);
        if (name.length >= 2) meta.playerName = name;
        return;
      }

      if (type === 'queue:join') {
        const gameId = String(msg.gameId ?? '');
        if (!VALID_GAME_IDS.has(gameId)) return;
        const name = String(msg.playerName ?? '').trim().slice(0, 32);
        if (name.length >= 2) meta.playerName = name;

        leaveCurrentRoom(meta, true);
        removeFromQueues(meta);

        const q = (queues.get(gameId) ?? []).filter(
          (c) => c.ws.readyState === WebSocket.OPEN && c.clientId !== meta.clientId
        );

        if (q.length > 0) {
          const opponent = q.shift()!;
          queues.set(gameId, q);
          const roomId = crypto.randomBytes(4).toString('hex').toUpperCase();
          opponent.roomId = roomId;
          opponent.slot = 1;
          opponent.gameId = gameId;
          meta.roomId = roomId;
          meta.slot = 2;
          meta.gameId = gameId;

          const room: OnlineRoom = {
            roomId,
            gameId,
            players: { 1: opponent, 2: meta },
            state: null,
            createdAt: Date.now(),
          };
          rooms.set(roomId, room);

          sendJson(opponent.ws, {
            type: 'match:found',
            roomId,
            gameId,
            slot: 1,
            opponentName: meta.playerName,
          });
          sendJson(meta.ws, {
            type: 'match:found',
            roomId,
            gameId,
            slot: 2,
            opponentName: opponent.playerName,
          });
        } else {
          meta.gameId = gameId;
          q.push(meta);
          queues.set(gameId, q);
          sendJson(ws, { type: 'queue:waiting', gameId });
        }
        broadcastLobbyStats();
        return;
      }

      if (type === 'queue:leave') {
        removeFromQueues(meta);
        sendJson(ws, { type: 'queue:left' });
        broadcastLobbyStats();
        return;
      }

      if (type === 'match:sync') {
        if (!meta.roomId) return;
        const room = rooms.get(meta.roomId);
        if (!room) return;
        room.state = msg.state;
        const peer = room.players[1].clientId === meta.clientId ? room.players[2] : room.players[1];
        sendJson(peer.ws, {
          type: 'match:state',
          roomId: room.roomId,
          gameId: room.gameId,
          fromSlot: meta.slot,
          state: msg.state,
        });
        return;
      }

      if (type === 'match:leave') {
        leaveCurrentRoom(meta, true);
        broadcastLobbyStats();
      }
    });

    ws.on('close', () => {
      removeFromQueues(meta);
      leaveCurrentRoom(meta, true);
      clients.delete(ws);
      broadcastLobbyStats();
    });
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT ?? 3000);
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Grand Parlor server listening on http://localhost:${PORT}`);
  });
}

startServer();
