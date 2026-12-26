// خادم بوابة توتال ونظام صيانة الأصول على Supabase. لا توجد أسرار في هذا الملف
import { createClient } from '@supabase/supabase-js';
import { createApi } from './core.js';
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const ORIGINS = ['https://total-fm.github.io'], T = () => db.from('portal_kv'), B = db.storage.from('portal');
const ok = (r: any) => { if (r.error) throw r.error; return r.data; };
const store = {
  get: async (key: string) => ok(await T().select('val').eq('key', key).maybeSingle())?.val ?? null,
  set: async (key: string, val: unknown) => { ok(await T().upsert({ key, val })); },
  add: async (key: string, val: unknown) => { const r = await T().insert({ key, val }); if (r.error?.code === '23505') return false; ok(r); return true; },
  del: async (key: string) => { ok(await T().delete().eq('key', key)); },
  list: async (p: string) => { const out: any[] = []; for (let i = 0; ; i += 1000) { const d = ok(await T().select('key,val').like('key', p + '%').order('key').range(i, i + 999)); out.push(...d); if (d.length < 1000) return out; } },
  delPrefix: async (p: string) => { ok(await T().delete().like('key', p + '%')); },
  putBin: async (k: string, u: Uint8Array) => { ok(await B.upload(k, u, { upsert: true, contentType: 'image/jpeg' })); },
  getBin: async (k: string) => { const r = await B.download(k); return r.data ? new Uint8Array(await r.data.arrayBuffer()) : null; },
  delBin: async (p: string) => { const f = p.endsWith('/') ? ok(await B.list(p.slice(0, -1))).map((x: any) => p + x.name) : [p]; if (f.length) ok(await B.remove(f)); },
};
// دخول الإدارة هو نفسه دخول نظام التوقيع: نتحقق من الجلسة فقط ولا نعدّل بياناته
const adminOk = async (hash: string) => { const s: any = ok(await db.from('esign_kv').select('val').eq('key', 'sess/' + hash).maybeSingle())?.val; return !!s && s.exp > Date.now(); };
const api = createApi({ store, adminOk });
const corsFor = (o: string | null) => ({ 'access-control-allow-origin': ORIGINS.includes(o || '') ? o! : ORIGINS[0], 'access-control-allow-methods': 'GET,POST,PUT,DELETE', 'access-control-allow-headers': 'authorization,content-type', 'access-control-max-age': '86400', vary: 'origin' });
Deno.serve(async req => {
  const cors = corsFor(req.headers.get('origin'));
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (+(req.headers.get('content-length') || 0) > 6e6) return new Response('{"error":"الصور كبيرة. قلّل عددها"}', { status: 413, headers: { ...cors, 'content-type': 'application/json' } });
  const path = new URL(req.url).pathname.replace(/^\/(functions\/v1\/)?portal\//, '');
  const r = await api(req, path, (req.headers.get('x-forwarded-for') || '').split(',')[0].trim());
  for (const [k, v] of Object.entries(cors)) r.headers.set(k, v); return r;
});
