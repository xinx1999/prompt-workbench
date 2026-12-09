import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 5173);

const PROXY_PREFIX = '/__ai/';
const PROXY_KINDS = new Set(['models', 'chat/completions']);
const MAX_BODY_BYTES = 32 * 1024 * 1024;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Private-Network': 'true'
  };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    ...corsHeaders(),
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function handleProxy(req, res, url) {
  const kind = decodeURIComponent(url.pathname.slice(PROXY_PREFIX.length));

  if (kind === 'ping') {
    sendJson(res, 200, { ok: true, service: 'prompt-workbench-ai-proxy' });
    return;
  }

  if (!PROXY_KINDS.has(kind)) {
    sendJson(res, 404, { error: '不支持的代理路径：' + kind });
    return;
  }

  const base = (url.searchParams.get('base') || '').trim();
  if (!/^https?:\/\/[^\s]+$/i.test(base)) {
    sendJson(res, 400, { error: 'AI 地址无效，请填写完整的 http(s) 地址，末尾带 /v1' });
    return;
  }

  const target = new URL(base.replace(/\/+$/, '') + '/' + kind);
  const headers = { accept: 'application/json' };
  if (req.headers.authorization) headers.authorization = req.headers.authorization;
  if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];

  let payload;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    try {
      payload = await readBody(req);
    } catch (error) {
      sendJson(res, 413, { error: error.message });
      return;
    }
  }

  const startedAt = Date.now();
  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body: payload && payload.length ? payload : undefined
    });
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(upstream.status, {
      ...corsHeaders(),
      'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
      'Content-Length': buffer.length
    });
    res.end(req.method === 'HEAD' ? undefined : buffer);
    console.log(`PROXY ${req.method} ${kind} -> ${target.origin} ${upstream.status} (${Date.now() - startedAt}ms)`);
  } catch (error) {
    sendJson(res, 502, { error: `连不上 AI 服务 ${target.origin}（${error.message}）。确认该服务已启动、端口正确` });
    console.error(`PROXY ${req.method} ${kind} -> ${target.origin} FAILED ${error.message}`);
  }
}

function resolveStatic(pathname) {
  const decoded = decodeURIComponent(pathname);
  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const fullPath = path.resolve(root, relative);
  if (fullPath !== root && !fullPath.startsWith(root + path.sep)) return null;
  return fullPath;
}

function handleStatic(req, res, fullPath) {
  fs.stat(fullPath, (error, stats) => {
    if (error || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
      return;
    }
    const type = MIME_TYPES[path.extname(fullPath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': stats.size });
    fs.createReadStream(fullPath).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));

  if (url.pathname.startsWith(PROXY_PREFIX)) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, corsHeaders());
      res.end();
      return;
    }
    handleProxy(req, res, url).catch((error) => sendJson(res, 500, { error: error.message }));
    return;
  }

  const fullPath = resolveStatic(url.pathname);
  if (!fullPath) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('403 Forbidden');
    return;
  }
  handleStatic(req, res, fullPath);
});

function openBrowser(url) {
  if (process.env.NO_OPEN) return;
  const launch = process.platform === 'win32'
    ? ['cmd', ['/c', 'start', '', url]]
    : process.platform === 'darwin'
      ? ['open', [url]]
      : ['xdg-open', [url]];
  try {
    const child = spawn(launch[0], launch[1], { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
  } catch (error) {
    /* 打不开浏览器不影响服务，用户可手动访问地址 */
  }
}

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`端口 ${port} 已被占用。换一个端口：PORT=5174 npm start`);
    process.exit(1);
  }
  throw error;
});

const address = `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`;
server.listen(port, host, () => {
  console.log('AI 短剧提示词工作台已启动');
  console.log('  页面地址  ' + address);
  console.log('  AI 代理   ' + address + PROXY_PREFIX + 'models?base=<AI 地址>');
  console.log('');
  console.log('浏览器通过这个代理访问 Ollama / LM Studio，不受 CORS 限制。');
  console.log('停止服务：Ctrl + C');
  openBrowser(address);
});
