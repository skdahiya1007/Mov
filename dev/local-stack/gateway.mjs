// Local development gateway that mirrors the hosted Supabase URL layout:
//   /auth/v1/*    -> Supabase Auth (GoTrue) on :9999
//   /rest/v1/*    -> PostgREST on :3001
//   /storage/v1/* -> a small Storage-API-compatible service implemented here.
// Storage metadata lives in storage.objects and every operation runs as the caller's
// Postgres role with their JWT claims, so the RLS policies from supabase/migrations are
// enforced exactly as on hosted Supabase. File bytes are stored on local disk.
// Development only. Hosted Supabase replaces all of this.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pg from 'pg';
import jwt from 'jsonwebtoken';

const SECRET = process.env.LS_JWT_SECRET || 'super-secret-jwt-token-with-at-least-32-characters-long';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../.local-stack/storage');
const pool = new pg.Pool({ connectionString: `postgres://supabase_storage_admin:postgres@127.0.0.1:5432/${process.env.LS_DB || 'movesedu'}` });
const PORT = 54321;

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type, x-upsert, prefer, range, accept-profile, content-profile, cache-control, x-supabase-api-version',
  'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
  'access-control-expose-headers': 'content-range, content-length',
};

function proxy(req, res, port, stripPrefix) {
  const target = req.url.slice(stripPrefix.length) || '/';
  const headers = { ...req.headers, host: `127.0.0.1:${port}` };
  const up = http.request({ host: '127.0.0.1', port, path: target, method: req.method, headers }, (r) => {
    res.writeHead(r.statusCode, { ...r.headers, ...cors });
    r.pipe(res);
  });
  up.on('error', (e) => send(res, 502, { message: 'upstream unavailable: ' + e.message }));
  req.pipe(up);
}

function send(res, status, body, extra = {}) {
  res.writeHead(status, { 'content-type': 'application/json', ...cors, ...extra });
  res.end(JSON.stringify(body));
}

function claimsFrom(req) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : req.headers.apikey;
  if (!token) return { role: 'anon' };
  try { return jwt.verify(token, SECRET); } catch { return null; }
}

async function asUser(claims, fn) {
  const c = await pool.connect();
  try {
    await c.query('begin');
    const role = ['anon', 'authenticated', 'service_role'].includes(claims.role) ? claims.role : 'anon';
    await c.query(`set local role ${role}`);
    await c.query("select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)", [JSON.stringify(claims), claims.sub || '']);
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
}

const safe = (p) => p.split('/').filter((s) => s && s !== '..' && s !== '.').join('/');
const diskPath = (bucket, name) => path.join(ROOT, safe(bucket), safe(name));
async function readBody(req) { const chunks = []; for await (const c of req) chunks.push(c); return Buffer.concat(chunks); }

async function storage(req, res) {
  const url = new URL(req.url, 'http://x');
  const p = decodeURIComponent(url.pathname.replace(/^\/storage\/v1/, ''));
  // Signed downloads carry their own token and need no Authorization header.
  let m = p.match(/^\/object\/sign\/([^/]+)\/(.+)$/);
  if (m && req.method === 'GET') {
    try {
      const t = jwt.verify(url.searchParams.get('token') || '', SECRET);
      if (t.url !== `${m[1]}/${m[2]}`) throw new Error('mismatch');
      return serveFile(res, m[1], m[2], url.searchParams.has('download'));
    } catch { return send(res, 400, { statusCode: '400', error: 'InvalidSignature', message: 'Invalid or expired signature' }); }
  }
  const claims = claimsFrom(req);
  if (!claims) return send(res, 401, { statusCode: '401', error: 'Unauthorized', message: 'Invalid JWT' });

  try {
    if (m && req.method === 'POST') {
      const { expiresIn = 60 } = JSON.parse((await readBody(req)).toString() || '{}');
      const rows = await asUser(claims, (c) => c.query('select 1 from storage.objects where bucket_id=$1 and name=$2', [m[1], m[2]]));
      if (!rows.rowCount) return send(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
      const token = jwt.sign({ url: `${m[1]}/${m[2]}` }, SECRET, { expiresIn });
      return send(res, 200, { signedURL: `/object/sign/${m[1]}/${encodeURI(m[2])}?token=${token}` });
    }
    m = p.match(/^\/object\/list\/([^/]+)$/);
    if (m && req.method === 'POST') {
      const { prefix = '', limit = 100 } = JSON.parse((await readBody(req)).toString() || '{}');
      const r = await asUser(claims, (c) => c.query("select id, name, metadata, created_at, updated_at from storage.objects where bucket_id=$1 and name like $2 order by name limit $3", [m[1], (prefix ? prefix.replace(/\/?$/, '/') : '') + '%', limit]));
      return send(res, 200, r.rows.map((o) => ({ ...o, name: o.name.slice(prefix ? prefix.replace(/\/?$/, '/').length : 0) })));
    }
    m = p.match(/^\/object\/([^/]+)$/);
    if (m && req.method === 'DELETE') {
      const { prefixes = [] } = JSON.parse((await readBody(req)).toString() || '{}');
      const r = await asUser(claims, (c) => c.query('delete from storage.objects where bucket_id=$1 and name = any($2) returning name', [m[1], prefixes]));
      for (const o of r.rows) fs.rmSync(diskPath(m[1], o.name), { force: true });
      return send(res, 200, r.rows.map((o) => ({ name: o.name, bucket_id: m[1] })));
    }
    m = p.match(/^\/object\/(?:authenticated\/|public\/)?([^/]+)\/(.+)$/);
    if (m && (req.method === 'POST' || req.method === 'PUT')) {
      const [bucket, name] = [m[1], m[2]];
      let buf = await readBody(req); let mime = req.headers['content-type'] || 'application/octet-stream';
      if (mime.startsWith('multipart/form-data')) {
        const form = await new Request('http://x', { method: 'POST', headers: { 'content-type': mime }, body: buf }).formData();
        const file = [...form.values()].find((v) => typeof v === 'object');
        if (!file) return send(res, 400, { statusCode: '400', error: 'NoFile', message: 'No file in form' });
        mime = file.type || 'application/octet-stream'; buf = Buffer.from(await file.arrayBuffer());
      }
      const b = (await pool.query('select * from storage.buckets where id=$1', [bucket])).rows[0];
      if (!b) return send(res, 400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
      if (b.file_size_limit && buf.length > Number(b.file_size_limit)) return send(res, 413, { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' });
      if (b.allowed_mime_types?.length && !b.allowed_mime_types.includes(mime)) return send(res, 415, { statusCode: '415', error: 'invalid_mime_type', message: `mime type ${mime} is not supported` });
      const upsert = req.headers['x-upsert'] === 'true';
      const meta = { size: buf.length, mimetype: mime, eTag: crypto.createHash('md5').update(buf).digest('hex') };
      const sql = upsert
        ? 'insert into storage.objects(bucket_id,name,owner,metadata) values($1,$2,$3,$4) on conflict (bucket_id,name) do update set metadata=excluded.metadata, updated_at=now() returning id'
        : 'insert into storage.objects(bucket_id,name,owner,metadata) values($1,$2,$3,$4) returning id';
      const r = await asUser(claims, (c) => c.query(sql, [bucket, name, claims.sub || null, meta]));
      fs.mkdirSync(path.dirname(diskPath(bucket, name)), { recursive: true });
      fs.writeFileSync(diskPath(bucket, name), buf);
      return send(res, 200, { Id: r.rows[0].id, Key: `${bucket}/${name}`, id: r.rows[0].id, path: name, fullPath: `${bucket}/${name}` });
    }
    if (m && req.method === 'GET') {
      const r = await asUser(claims, (c) => c.query('select 1 from storage.objects where bucket_id=$1 and name=$2', [m[1], m[2]]));
      if (!r.rowCount) return send(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
      return serveFile(res, m[1], m[2], false);
    }
    return send(res, 404, { message: 'route not implemented in local storage: ' + req.method + ' ' + p });
  } catch (e) {
    console.error('[storage]', req.method, p, e.message);
    const rls = /row-level security|permission denied/i.test(e.message);
    const dup = /duplicate key/i.test(e.message);
    return send(res, rls ? 403 : dup ? 409 : 500, { statusCode: rls ? '403' : dup ? '409' : '500', error: rls ? 'Unauthorized' : dup ? 'Duplicate' : 'Error', message: rls ? 'new row violates row-level security policy' : dup ? 'The resource already exists' : e.message });
  }
}

async function serveFile(res, bucket, name, asDownload) {
  const f = diskPath(bucket, name);
  if (!fs.existsSync(f)) return send(res, 404, { message: 'not found' });
  const meta = (await pool.query('select metadata from storage.objects where bucket_id=$1 and name=$2', [bucket, name])).rows[0]?.metadata || {};
  res.writeHead(200, { 'content-type': meta.mimetype || 'application/octet-stream', ...cors,
    ...(asDownload ? { 'content-disposition': `attachment; filename="${path.basename(name)}"` } : {}) });
  fs.createReadStream(f).pipe(res);
}

http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (req.url.startsWith('/auth/v1')) return proxy(req, res, 9999, '/auth/v1');
  if (req.url.startsWith('/rest/v1')) return proxy(req, res, 3001, '/rest/v1');
  if (req.url.startsWith('/storage/v1')) return storage(req, res);
  send(res, 404, { message: 'Not available in local stack: ' + req.url });
}).listen(PORT, '127.0.0.1', () => console.log('gateway on', PORT));
