// محرك نظام صيانة الأصول: يعمل بنفس الكود على الخادم وفي النسخة التجريبية داخل المتصفح
import { CAT, COND, CRIT, GONE, OWN, PARTS } from './kinds.js';

const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', B62 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', DAY = 864e5, enc = new TextEncoder();
const rnd = (n, set) => { let s = ''; const lim = 256 - 256 % set.length; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < lim && s.length < n) s += set[b % set.length]; return s; };
const toHex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async t => toHex(await crypto.subtle.digest('SHA-256', enc.encode(t)));
const kdf = async (pw, salt) => toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 210000 }, await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']), 256));
const same = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !d; };
class E extends Error { constructor(st, m, code) { super(m); this.st = st; this.code = code; } }
const txt = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
const str = (v, max, name, min = 1) => { v = txt(v, max); if (v.length < min) throw new E(400, `أدخل ${name}`); return v; };
const pick = (o, v, d) => Object.hasOwn(o, v) ? v : d;
const date = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
export const normTel = p => String(p || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '').replace(/^00/, '').replace(/^966(5\d{8})$/, '0$1').replace(/^(5\d{8})$/, '0$1').slice(0, 15);
const MAXP = 4;

export function createApi({ store: S, adminOk, demo = false }) {
  const json = (d, st = 200) => new Response(JSON.stringify(d), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  const img = u => { if (!u) throw new E(404, 'لا توجد صورة'); return new Response(u, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } }); };
  // كل محاولة تحجز خانة مرقّمة قبل الفحص، فلا تفلت المحاولات المتزامنة من الحد. يرجع دالة تحرّر الخانة عند النجاح
  async function take(key, max, mins) {
    const p = `rl/${key}/`, w = p + Math.floor(Date.now() / (mins * 6e4)) + '/', all = await S.list(p), old = all.filter(r => !r.key.startsWith(w)), n = all.length - old.length;
    for (const r of old) await S.del(r.key);
    if (n < max) for (let i = 0; i < max; i++) { const k = w + (n + i) % max; if (await S.add(k, 1)) return () => S.del(k); }
    throw new E(429, `محاولات كثيرة. حاول بعد ${mins} دقيقة`);
  }
  const bearer = r => (r.headers.get('authorization') || '').slice(7);

  // من يتصل: الإدارة (نفس دخول بوابة توتال) أو فني برمزه
  async function who(req, adminOnly) {
    const t = bearer(req), s = t && await S.get('tsess/' + await sha(t));
    if (s) { const m = s.exp > Date.now() && await S.get('team/' + s.id); if (m && m.active) { if (adminOnly) throw new E(403, 'هذا الإجراء للإدارة فقط'); return { role: 'tech', id: m.id, name: m.name }; } throw new E(401, 'انتهى دخولك. سجّل الدخول من جديد', 'auth'); }
    if (demo || t && await adminOk(await sha(t))) return { role: 'admin', name: 'إدارة توتال' };
    throw new E(401, 'سجّل الدخول أولًا', 'auth');
  }
  const admin = req => who(req, true);

  // رقم متسلسل لا يتكرر حتى لو تزامن طلبان
  async function serial(k, pre) { let n = ((await S.get('seq/' + k))?.n || 0) + 1; while (!await S.add(`no/${k}/${n}`, { at: Date.now() })) n++; await S.set('seq/' + k, { n }); return pre + '-' + String(n).padStart(4, '0'); }
  // أصول سُجّلت قبل إضافة الملكية هي أصول عملاء تحت الصيانة
  const norm = a => ({ own: 'contract', contract: '', life: 'use', crit: '', keeper: '', ...a });
  const asset = async id => { const a = await S.get('as/' + id); if (!a) throw new E(404, 'الأصل غير موجود'); return norm(a); };
  const inReg = a => { if (a.life === 'gone') throw new E(409, 'هذا الأصل مستبعد من السجل'); return a; };
  // سجل حركة الأصل: يُضاف إليه ولا يُعدّل
  const mlog = (id, type, by, x = {}) => S.set(`mv/${id}/${Date.now()}-${rnd(4, B62)}`, { type, by, at: Date.now(), ...x });
  const spot = a => [a.site, a.place].filter(Boolean).join('، ');
  const order = async id => { const [o, d] = await Promise.all([S.get('wo/' + id), S.get('done/' + id)]); if (!o) throw new E(404, 'أمر العمل غير موجود'); return { ...o, done: d, state: d ? 'closed' : o.state }; };
  const log = (id, type, by, x = {}) => S.set(`ev/${id}/${Date.now()}-${rnd(4, B62)}`, { type, by, at: Date.now(), ...x });
  const live = o => { if (o.state === 'closed') throw new E(409, 'أمر العمل مغلق ومحفوظ، ولا يمكن تعديله'); if (o.state === 'cancelled') throw new E(409, 'أمر العمل ملغى'); };
  const rows = async p => (await S.list(p)).map(x => ({ ...x.val, _k: x.key.slice(p.length) }));

  const money = v => { if (v === '' || v == null) return null; const n = +v; if (!(n >= 0 && n <= 1e8)) throw new E(400, 'اكتب المبلغ بالأرقام فقط'); return Math.round(n * 100) / 100; };
  // o: الأصل قبل التعديل. الحقول التي لا تخص نوع الملكية تُفرّغ
  async function fields(b, o = {}) {
    b = { ...o, ...b }; const own = pick(OWN, b.own, ''); if (!own) throw new E(400, 'حدد الملكية: ضمن عقد صيانة أم ملك توتال');
    const f = { own, name: str(b.name, 90, 'اسم الأصل', 2), cat: pick(CAT, b.cat, 'other'), site: str(b.site, 90, own === 'total' ? 'موقع الأصل الحالي' : 'اسم الموقع أو المشروع', 2), place: txt(b.place, 120), maker: txt(b.maker, 80), serial: txt(b.serial, 60), installed: date(b.installed), warranty: date(b.warranty), notes: txt(b.notes, 1000), cond: pick(COND, b.cond, 'run'), crit: pick(CRIT, String(b.crit), ''), contract: '', keeper: '', life: 'use', supplier: '', bought: '', price: null, salvage: null, years: null };
    if (own === 'contract') { if (b.contract) { if (!await S.get('ct/' + b.contract)) throw new E(400, 'العقد غير موجود'); f.contract = String(b.contract); } return f; }
    Object.assign(f, { keeper: txt(b.keeper, 60), life: b.life === 'store' ? 'store' : 'use', supplier: txt(b.supplier, 80), bought: date(b.bought), price: money(b.price), salvage: money(b.salvage), years: b.years === '' || b.years == null ? null : Math.round(+b.years) });
    if (f.years != null && !(f.years >= 1 && f.years <= 60)) throw new E(400, 'العمر الإنتاجي بين سنة و60 سنة'); if (f.salvage != null && f.salvage > (f.price ?? 0)) throw new E(400, 'القيمة المتبقية لا تزيد على سعر الشراء'); return f;
  }
  const HIDE = ['price', 'salvage', 'supplier', 'years', 'bought'];
  // الصور تصل JPEG مصغّرة من الجهاز
  function photos(a) {
    a = Array.isArray(a) ? a : []; if (a.length > MAXP) throw new E(400, `الحد ${MAXP} صور`);
    return a.map(s => { let u; try { u = Uint8Array.from(atob(String(s)), c => c.charCodeAt(0)); } catch { throw new E(400, 'صورة غير صالحة'); } if (u.length > 9e5 || u[0] !== 0xff || u[1] !== 0xd8 || u[2] !== 0xff) throw new E(400, 'صورة غير صالحة أو كبيرة'); return u; });
  }
  const putPhotos = (id, pre, us) => Promise.all(us.map(async (u, i) => { const k = `${pre}${i}-${rnd(5, B62)}`; await S.putBin(`o/${id}/${k}`, u); return k; }));

  async function create(a, b, by) {
    inReg(a); const text = str(b.text, 1500, 'وصف المشكلة', 3), us = photos(b.photos), id = rnd(16, B62);
    const tech = by.role === 'admin' && b.tech ? (await S.get('team/' + b.tech))?.id || null : by.role === 'tech' ? by.id : null;
    const no = await serial('wo', 'WO'), o = { id, no, asset: a.id, text, urgent: !!b.urgent, tech, by: { role: by.role, name: by.name, phone: by.phone || '' }, created: Date.now(), state: 'open', photos: await putPhotos(id, 'b', us) };
    await S.set('wo/' + id, o); await log(id, 'created', by.name);
    const cond = b.stopped ? 'stop' : a.cond === 'run' ? 'warn' : a.cond; if (cond !== a.cond) await S.set('as/' + a.id, { ...await asset(a.id), cond });
    return o;
  }
  const byCode = async c => { c = String(c).toUpperCase(); const id = /^[A-Z0-9]{10}$/.test(c) && await S.get('code/' + c); if (!id) throw new E(404, 'هذا الباركود غير مسجّل. تواصل مع توتال'); return asset(id.id); };
  const contractF = b => ({ name: str(b.name, 90, 'اسم العقد', 2), client: str(b.client, 90, 'اسم العميل', 2), no: txt(b.no, 40), start: date(b.start), end: date(b.end), parts: pick(PARTS, b.parts, '') });

  const R = [
    ['GET', 'me', async req => { let me = null; try { me = await who(req); } catch { /* غير مسجّل */ } return json({ me, demo }); }],
    // الدخول بالجوال ورمز من 6 أرقام تصدره الإدارة
    ['POST', 'tech/login', async (req, _, ip) => {
      const b = await req.json(), phone = normTel(b.phone), k = 'tl/' + (phone || 'x'), k2 = 'tlip/' + (ip || 'x'); const f1 = await take(k, 6, 15), f2 = await take(k2, 20, 15);
      const m = (await rows('team/')).find(x => x.phone === phone && x.active);
      if (!m || !same(await kdf(String(b.pin || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)), m.salt), m.hash)) throw new E(403, 'رقم الجوال أو الرمز غير صحيح');
      const token = rnd(43, B62); await f1(); await f2(); await S.set('tsess/' + await sha(token), { id: m.id, exp: Date.now() + 60 * DAY }); return json({ token, name: m.name });
    }],
    ['POST', 'tech/logout', async req => { await S.del('tsess/' + await sha(bearer(req))); return json({}); }],

    ['GET', 'all', async req => {
      const me = await who(req), [as, wo, dn, tm, ct] = await Promise.all(['as/', 'wo/', 'done/', 'team/', 'ct/'].map(rows)), D = new Map(dn.map(d => [d._k, d]));
      return json({ me, assets: as.map(({ _k, ...a }) => { a = norm(a); if (me.role !== 'admin') for (const k of HIDE) delete a[k]; return a; }).sort((a, b) => b.created - a.created),
        contracts: ct.map(({ _k, ...c }) => c).sort((a, b) => a.name.localeCompare(b.name, 'ar')),
        orders: wo.map(o => { const d = D.get(o.id); return { id: o.id, no: o.no, asset: o.asset, text: o.text, urgent: o.urgent, tech: o.tech, from: o.by.role, by: o.by.name, created: o.created, startedAt: o.startedAt || null, state: d ? 'closed' : o.state, closedAt: d?.at || null, fix: d?.fix || '', closer: d?.by || '', parts: d?.parts || '', cost: d?.cost ?? null }; }).sort((a, b) => b.created - a.created),
        team: tm.map(m => ({ id: m.id, name: m.name, job: m.job, active: m.active, ...(me.role === 'admin' ? { phone: m.phone, created: m.created } : {}) })).sort((a, b) => a.name.localeCompare(b.name, 'ar')) });
    }],

    ['POST', 'assets', async req => { const me = await admin(req), f = await fields(await req.json()), id = rnd(16, B62), code = rnd(10, ALPHA), a = { id, tag: await serial('as', 'AST'), code, ...f, photo: null, created: Date.now() }; await S.set('code/' + code, { id }); await S.set('as/' + id, a); await mlog(id, 'reg', me.name, { to: a.keeper || spot(a) }); return json(a); }],
    ['PUT', 'assets/:id', async (req, [id]) => {
      const me = await admin(req), o = inReg(await asset(id)), a = { ...o, ...await fields(await req.json(), o) }; await S.set('as/' + id, a);
      if (a.own !== o.own) await mlog(id, 'own', me.name, { from: OWN[o.own][0], to: OWN[a.own][0] }); if (spot(a) !== spot(o)) await mlog(id, 'move', me.name, { from: spot(o), to: spot(a) }); if (a.keeper !== o.keeper) await mlog(id, 'cust', me.name, { from: o.keeper, to: a.keeper }); return json(a);
    }],
    ['GET', 'assets/:id/log', async (req, [id]) => { await who(req); await asset(id); return json((await S.list(`mv/${id}/`)).map(x => x.val).sort((a, b) => b.at - a.at)); }],
    // نقل أصل توتال وتسليم عهدته
    ['POST', 'assets/:id/hand', async (req, [id]) => {
      const me = await admin(req), o = inReg(await asset(id)), b = await req.json(); if (o.own !== 'total') throw new E(400, 'العهدة لأصول توتال فقط');
      const a = { ...o, site: str(b.site, 90, 'موقع الأصل', 2), place: txt(b.place, 120), keeper: txt(b.keeper, 60), life: b.life === 'store' ? 'store' : 'use' }, mv = spot(a) !== spot(o) || a.life !== o.life, cu = a.keeper !== o.keeper; if (!mv && !cu) throw new E(400, 'لم يتغير الموقع ولا المستلم');
      if (a.life === 'use' && !a.keeper) throw new E(400, 'اكتب اسم مستلم العهدة'); await S.set('as/' + id, a); const text = txt(b.note, 300), at = x => spot(x) + (x.life === 'store' ? ' (المستودع)' : '');
      if (cu) await mlog(id, 'cust', me.name, { from: o.keeper, to: a.keeper, text }); if (mv) await mlog(id, 'move', me.name, { from: at(o), to: at(a), text: cu ? '' : text }); return json(a);
    }],
    // الجرد: من يقف عند الأصل يؤكد وجوده وحالته
    ['POST', 'assets/:id/check', async (req, [id]) => { const me = await who(req), o = inReg(await asset(id)), b = await req.json(), cond = pick(COND, b.cond, o.cond), text = txt(b.note, 300); await S.set('as/' + id, { ...o, cond, checked: { at: Date.now(), by: me.name } }); await mlog(id, 'check', me.name, { to: COND[cond], text }); return json({}); }],
    ['POST', 'assets/:id/retire', async (req, [id]) => {
      const me = await admin(req), o = inReg(await asset(id)), b = await req.json(); if (!GONE[o.own].includes(b.why)) throw new E(400, 'اختر سبب الاستبعاد');
      for (const x of await rows('wo/')) if (x.asset === id && x.state !== 'cancelled' && !await S.get('done/' + x.id)) throw new E(409, `أغلق أمر العمل ${x.no} أو ألغه أولًا`);
      const text = txt(b.note, 300); await S.set('as/' + id, { ...o, life: 'gone', gone: { at: Date.now(), by: me.name, why: b.why, text, was: o.life } }); await mlog(id, 'gone', me.name, { to: b.why, text }); return json({});
    }],
    ['POST', 'assets/:id/restore', async (req, [id]) => { const me = await admin(req), { gone, ...o } = await asset(id); if (o.life !== 'gone') throw new E(409, 'الأصل قيد السجل'); await S.set('as/' + id, { ...o, life: gone?.was || 'use' }); await mlog(id, 'back', me.name); return json({}); }],

    ['POST', 'contracts', async req => { await admin(req); const c = { id: rnd(12, B62), ...contractF(await req.json()), created: Date.now() }; await S.set('ct/' + c.id, c); return json(c); }],
    ['PUT', 'contracts/:id', async (req, [id]) => { await admin(req); const c = await S.get('ct/' + id); if (!c) throw new E(404, 'العقد غير موجود'); const n = { ...c, ...contractF(await req.json()) }; await S.set('ct/' + id, n); return json(n); }],
    ['DELETE', 'contracts/:id', async (req, [id]) => { await admin(req); if ((await rows('as/')).some(a => a.contract === id)) throw new E(409, 'على هذا العقد أصول مسجّلة. انقلها إلى عقد آخر أولًا'); await S.del('ct/' + id); return json({}); }],
    ['PUT', 'assets/:id/photo', async (req, [id]) => { await admin(req); const a = await asset(id), us = photos([(await req.json()).photo]), k = rnd(6, B62); await S.putBin(`a/${id}/${k}`, us[0]); if (a.photo) await S.delBin(`a/${id}/${a.photo}`); await S.set('as/' + id, { ...a, photo: k }); return json({ photo: k }); }],
    ['GET', 'assets/:id/photo', async (req, [id]) => { await who(req); const a = await asset(id); return img(a.photo && await S.getBin(`a/${id}/${a.photo}`)); }],
    ['DELETE', 'assets/:id', async (req, [id]) => {
      await admin(req); const a = await asset(id);
      // الحذف لتصحيح تسجيل خاطئ فقط. ما له أعمال أو حركة يُستبعد ويبقى في الأرشيف
      if ((await rows('wo/')).some(o => o.asset === id) || (await S.list(`mv/${id}/`)).some(x => x.val.type !== 'reg')) throw new E(409, 'لهذا الأصل سجل محفوظ. استبعده بدل حذفه');
      await Promise.all([S.del('code/' + a.code), S.del('as/' + id), S.delPrefix(`mv/${id}/`), S.delBin(`a/${id}/`)]); return json({});
    }],

    ['POST', 'orders', async req => { const me = await who(req), b = await req.json(); return json(await create(await asset(String(b.asset)), b, me)); }],
    ['GET', 'orders/:id', async (req, [id]) => { await who(req); const o = await order(id); return json({ ...o, events: (await S.list(`ev/${id}/`)).map(x => x.val).sort((a, b) => a.at - b.at) }); }],
    ['PUT', 'orders/:id', async (req, [id]) => {
      const me = await admin(req), o = await order(id), b = await req.json(); live(o); const r = await S.get('wo/' + id);
      if ('text' in b) r.text = str(b.text, 1500, 'وصف المشكلة', 3); if ('urgent' in b) r.urgent = !!b.urgent;
      if ('tech' in b) { const m = b.tech && await S.get('team/' + b.tech); r.tech = m ? m.id : null; if (r.tech !== o.tech) await log(id, 'assign', me.name, { to: m?.name || '' }); }
      await S.set('wo/' + id, r); return json(await order(id));
    }],
    ['POST', 'orders/:id/start', async (req, [id]) => { const me = await who(req), o = await order(id); live(o); if (o.state === 'open') { const r = await S.get('wo/' + id); r.state = 'progress'; r.startedAt = Date.now(); if (!r.tech && me.role === 'tech') r.tech = me.id; await S.set('wo/' + id, r); await log(id, 'start', me.name); } return json(await order(id)); }],
    ['POST', 'orders/:id/note', async (req, [id]) => { const me = await who(req), o = await order(id); live(o); await log(id, 'note', me.name, { text: str((await req.json()).text, 800, 'الملاحظة', 2) }); return json({}); }],
    // الإغلاق يُكتب مرة واحدة ولا يُعدّل بعدها
    ['POST', 'orders/:id/close', async (req, [id]) => {
      const me = await who(req), o = await order(id); live(o); const b = await req.json(), fix = str(b.fix, 2000, 'ما تم معالجته', 3), us = photos(b.photos), cost = b.cost === '' || b.cost == null ? null : Math.round(Math.max(0, Math.min(1e7, +b.cost || 0)) * 100) / 100;
      const at = Date.now(), ph = await putPhotos(id, 'f', us), after = pick(COND, b.after, 'run');
      if (!await S.add('done/' + id, { at, by: me.name, role: me.role, fix, parts: txt(b.parts, 500), cost, after, photos: ph })) { await Promise.all(ph.map(k => S.delBin(`o/${id}/${k}`))); throw new E(409, 'أُغلق أمر العمل من قبل'); }
      await log(id, 'closed', me.name); const a = await S.get('as/' + o.asset); if (a) await S.set('as/' + a.id, { ...a, cond: after, lastFix: at }); return json(await order(id));
    }],
    ['POST', 'orders/:id/cancel', async (req, [id]) => { const me = await admin(req), o = await order(id); live(o); const why = str((await req.json()).why, 300, 'سبب الإلغاء', 2), r = await S.get('wo/' + id); Object.assign(r, { state: 'cancelled', why }); await S.set('wo/' + id, r); await log(id, 'cancel', me.name, { text: why }); return json(await order(id)); }],
    ['DELETE', 'orders/:id', async (req, [id]) => { await admin(req); await order(id); await wipe(id); return json({}); }],
    ['GET', 'orders/:id/photo/:k', async (req, [id, k]) => { await who(req); return img(await S.getBin(`o/${id}/${k}`)); }],

    ['POST', 'team', async req => { await admin(req); const b = await req.json(), m = await person(b), pin = rnd(6, '0123456789'), salt = rnd(24, B62), id = rnd(12, B62); await S.set('team/' + id, { id, ...m, active: true, salt, hash: await kdf(pin, salt), created: Date.now() }); return json({ id, pin }); }],
    ['PUT', 'team/:id', async (req, [id]) => { await admin(req); const m = await S.get('team/' + id); if (!m) throw new E(404, 'الفني غير موجود'); const b = await req.json(); await S.set('team/' + id, { ...m, ...await person({ ...m, ...b }, id), active: 'active' in b ? !!b.active : m.active }); if (b.active === false) await kick(id); return json({}); }],
    ['POST', 'team/:id/pin', async (req, [id]) => { await admin(req); const m = await S.get('team/' + id); if (!m) throw new E(404, 'الفني غير موجود'); const pin = rnd(6, '0123456789'), salt = rnd(24, B62); await S.set('team/' + id, { ...m, salt, hash: await kdf(pin, salt) }); await kick(id); return json({ pin }); }],

    // أنظمة تضيفها الإدارة إلى البوابة لاحقًا
    ['GET', 'systems', async req => { await admin(req); return json((await S.get('cfg/systems'))?.list || []); }],
    ['PUT', 'systems', async req => { await admin(req); const l = ((await req.json()).list || []).slice(0, 40).map(s => { const url = txt(s.url, 400); if (!/^https:\/\/[^\s]+\.[^\s]+$/i.test(url)) throw new E(400, 'اكتب رابط النظام كاملًا ويبدأ بـ https://'); return { id: /^\w{6,20}$/.test(s.id) ? s.id : rnd(10, B62), name: str(s.name, 40, 'اسم النظام', 2), sub: txt(s.sub, 60), icon: /^[a-z]{2,12}$/.test(s.icon) ? s.icon : 'grid', url }; }); await S.set('cfg/systems', { list: l }); return json(l); }],

    // صفحة الباركود: مفتوحة لمن يمسحه، ولا تعرض السجل ولا أسماء ولا تكاليف
    ['GET', 'a/:c', async (_, [c]) => {
      const a = await byCode(c), os = (await rows('wo/')).filter(o => o.asset === a.id), dn = await Promise.all(os.map(o => S.get('done/' + o.id))), op = os.filter((o, i) => !dn[i] && o.state !== 'cancelled');
      return json({ name: a.name, tag: a.tag, cat: a.cat, site: a.site, place: a.place, own: a.own, gone: a.life === 'gone', cond: a.cond, photo: !!a.photo, lastFix: Math.max(0, ...dn.map(d => d?.at || 0)) || null, open: op.sort((x, y) => y.created - x.created).slice(0, 3).map(o => ({ no: o.no, created: o.created, state: o.state })) });
    }],
    ['GET', 'a/:c/id', async (req, [c]) => { await who(req); return json({ id: (await byCode(c)).id }); }],
    ['GET', 'a/:c/photo', async (_, [c]) => { const a = await byCode(c); return img(a.photo && await S.getBin(`a/${a.id}/${a.photo}`)); }],
    ['POST', 'a/:c/report', async (req, [c], ip) => {
      const a = await byCode(c), k = 'rep/' + (ip || 'x'), k2 = 'repa/' + a.id; const b = await req.json(); await take(k, 6, 60); await take(k2, 15, 60);
      const o = await create(a, { text: b.text, urgent: b.urgent, stopped: false, photos: (b.photos || []).slice(0, 3) }, { role: 'public', name: str(b.name, 60, 'اسمك', 2), phone: normTel(b.phone) }); return json({ no: o.no });
    }],
  ].map(([m, p, f]) => [m, new RegExp('^' + p.replace(/:\w+/g, '([A-Za-z0-9-]+)') + '$'), f]);

  async function wipe(id) { await Promise.all([S.del('wo/' + id), S.del('done/' + id), S.delPrefix(`ev/${id}/`), S.delBin(`o/${id}/`)]); }
  async function kick(id) { for (const s of await S.list('tsess/')) if (s.val.id === id) await S.del(s.key); }
  async function person(b, self) { const m = { name: str(b.name, 60, 'اسم الفني', 2), job: txt(b.job, 40), phone: normTel(b.phone) }; if (!/^05\d{8}$/.test(m.phone)) throw new E(400, 'اكتب رقم جوال صحيحًا يبدأ بـ 05'); if ((await rows('team/')).some(x => x.phone === m.phone && x.id !== self)) throw new E(409, 'رقم الجوال مسجّل لفني آخر'); return m; }

  // path: ما بعد /portal/
  return async function handle(req, path, ip = '') {
    try {
      let known = false;
      for (const [m, re, f] of R) { const x = re.exec(path); if (x) { known = true; if (m === req.method) return await f(req, x.slice(1), ip); } }
      throw new E(known ? 405 : 404, 'غير موجود');
    } catch (e) {
      if (!(e instanceof E)) console.error(e);
      return json({ error: e instanceof E ? e.message : 'حدث خطأ غير متوقع. أعد المحاولة', code: e.code }, e.st || 500);
    }
  };
}
