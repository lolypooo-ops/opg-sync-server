import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const DATA_FILE = path.join(__dirname, 'gifts.json');
const INDEX_FILE = path.join(__dirname, 'index.html');

function readGifts() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveGifts(gifts) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(gifts.slice(-1000), undefined, 2), 'utf8');
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 512 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(INDEX_FILE, 'utf8'));
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    sendJson(res, 200, { ok: true, count: readGifts().length });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/gifts/all') {
    sendJson(res, 200, { gifts: readGifts().slice(-50).reverse() });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/api/gifts/inbox') {
    const userId = (url.searchParams.get('userId') || '').trim();
    const username = (url.searchParams.get('username') || '').replace(/^@/, '').toLowerCase();
    const list = readGifts().filter((item) => {
      if (userId && item.toUserId === userId) return true;
      if (username && item.toUsername && item.toUsername.toLowerCase() === username) return true;
      return false;
    });
    sendJson(res, 200, { gifts: list });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/gifts/send') {
    try {
      const body = await readBody(req);
      if (!body.gift || (!body.toUserId && !body.toUsername)) {
        sendJson(res, 400, { ok: false, error: 'gift and toUserId/toUsername are required' });
        return;
      }
      const list = readGifts();
      const record = {
        id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        fromUserId: String(body.fromUserId || ''),
        fromName: String(body.fromName || 'OPG User'),
        fromUsername: String(body.fromUsername || '').replace(/^@/, ''),
        toUserId: String(body.toUserId || ''),
        toUsername: String(body.toUsername || '').replace(/^@/, ''),
        gift: body.gift,
        message: body.message,
        date: Number(body.date || Math.floor(Date.now() / 1000)),
      };
      list.push(record);
      saveGifts(list);
      sendJson(res, 200, { ok: true, id: record.id, gift: record });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: String(err.message || err) });
    }
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`OPG Sync Server listening on http://localhost:${PORT}`);
});
