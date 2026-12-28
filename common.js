import { DEMO, api, app, ask, btn, busy, demoBar, h, icon, ls, sheet, show, shrink, svg, toast, token, CFG } from './ui.js?v=d81aa550';
import { CAT, COND, CRIT, LIFE, OST, OWN } from './kinds.js?v=d81aa550';
export const DAY = 864e5, go = x => { if (location.hash.slice(1) === x) dispatchEvent(new Event('hashchange')); else location.hash = x; };
export const reload = () => dispatchEvent(new Event('hashchange'));
export const base = () => CFG.base || location.href.replace(/#.*$/, '');
export const link = a => `${base()}#a-${a.code}`;
export const num = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? few : many}`;
export const ordersN = n => n ? num(n, 'أمر عمل واحد', 'أمرا عمل', 'أوامر عمل', 'أمر عمل') : 'لا أوامر عمل', assetsN = n => n ? num(n, 'أصل واحد', 'أصلان', 'أصول', 'أصلًا') : 'لا أصول';
export const date = t => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', year: 'numeric' }).format(t);
const day = t => new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long' }).format(t);
export const ago = t => { const s = (t - Date.now()) / 1000, f = new Intl.RelativeTimeFormat('ar-u-nu-latn', { numeric: 'auto' }), a = Math.abs(s); return a < 60 ? 'الآن' : a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour') : a < 86400 * 30 ? f.format(Math.round((new Date(t).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY), 'day') : day(t); };
export const span = ms => { const m = ms / 6e4; return m < 60 ? num(Math.max(1, Math.round(m)), 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة') : m < 2880 ? num(Math.round(m / 60), 'ساعة', 'ساعتان', 'ساعات', 'ساعة') : num(Math.round(m / 1440), 'يوم', 'يومان', 'أيام', 'يومًا'); };
export const wa = p => (p || '').replace(/^0(5\d{8})$/, '966$1');
const CC = { run: 'signed', warn: 'viewed', stop: 'expired' }, OC = { open: 'sent', progress: 'viewed', closed: 'signed', cancelled: 'draft' };
export const cond = c => h('span.st.' + CC[c], {}, COND[c]), ost = o => h('span.st.' + OC[o.state], {}, OST[o.state]);
export const catTile = (c, cls = '') => h('span.tile.' + CAT[c][2] + cls, {}, svg(CAT[c][1]));
export const inReg = a => a.life !== 'gone';
export const ownChip = o => h('span.own.' + o, {}, svg(OWN[o][2]), OWN[o][0]);
export const critChip = c => c && c < 3 && h('span.own.crit', {}, svg('alert'), CRIT[c][0]);
export const lifeChip = l => l && l !== 'use' && h('span.own', {}, LIFE[l]);
// حالة العقد من تاريخ نهايته
export const ctState = c => { if (!c?.end) return null; const d = Date.parse(c.end) + DAY - Date.now(); return d < 0 ? ['انتهى', 'expired'] : d < 30 * DAY ? ['ينتهي قريبًا', 'viewed'] : ['سارٍ', 'signed']; };
export const ctChip = c => { const s = ctState(c); return s && h('span.st.' + s[1], {}, s[0]); };
// مكان الأصل باختصار: أصول توتال تتبع من يستلمها، وأصول العقود تتبع موقعها
export const whereIs = a => a.own === 'total' ? [a.keeper && `عهدة ${a.keeper}`, a.site].filter(Boolean).join(' · ') : a.site + (a.place ? ' · ' + a.place : '');
export const isOpen = o => o.state === 'open' || o.state === 'progress';
export const orderRow = (o, a, extra) => h('button.line.ol', { type: 'button', onclick: () => go('am-order-' + o.id) }, h('span.tile.' + (!isOpen(o) ? 'grey' : o.urgent ? 'red' : 'navy'), {}, svg(o.state === 'closed' ? 'check' : o.urgent && isOpen(o) ? 'alert' : 'wrench')), h('span.tx', {}, h('strong', {}, o.text), h('small', {}, extra || (a ? `${a.name} · ${a.own === 'total' ? 'ملك توتال' : a.site}` : o.no))), h('span.end', {}, ost(o), h('small', {}, ago(o.closedAt || o.created))));
export const waitUI = () => { const r = i => h('.kr', {}, h('i.ks.q', { style: 'width:34px;height:34px' }), h('span.kt', {}, h('i.ks', { style: `width:${[62, 48, 70, 54][i % 4]}%;height:11px` }), h('i.ks.l', { style: `width:${[40, 58, 34][i % 3]}%;height:8px` }))); show(h('.bar'), h('main', { role: 'status', 'aria-label': 'جارٍ الفتح' }, h('i.ks', { style: 'width:140px;height:20px;margin:14px 0 22px' }), h('.card', {}, [0, 1, 2, 3, 4, 5].map(r)))); };

/* ---------- البيانات ---------- */
export const X = { me: null, assets: [], orders: [], team: [], contracts: [], live: [], A: new Map(), C: new Map(), T: new Map(), ready: false };
export async function load() { const d = await api('GET', 'all'); Object.assign(X, d, { A: new Map(d.assets.map(a => [a.id, a])), T: new Map(d.team.map(t => [t.id, t])), C: new Map(d.contracts.map(c => [c.id, c])), live: d.assets.filter(inReg), ready: true }); for (const a of X.assets) { a.orders = X.orders.filter(o => o.asset === a.id); a.open = a.orders.filter(isOpen); } return X; }
export const isAdmin = () => X.me?.role === 'admin';
let timer; export const stopPoll = () => clearInterval(timer);
// تحديث تلقائي كل 45 ثانية أثناء فتح الصفحة
export function poll(render) {
  clearInterval(timer); const sig = () => JSON.stringify([X.orders.map(o => [o.id, o.state, o.tech, o.text]), X.assets.map(a => [a.id, a.cond, a.name, a.own, a.life, a.keeper, a.site, a.checked?.at]), X.contracts]), here = location.hash;
  timer = setInterval(async () => {
    if (location.hash !== here) return clearInterval(timer); if (document.hidden) return; const b = sig(), old = new Set(X.orders.map(o => o.id)); try { await load(); } catch { return; }
    if (sig() === b) return; const n = X.orders.find(o => !old.has(o.id)); if (n) toast(`${n.from === 'public' ? 'بلاغ جديد' : 'أمر عمل جديد'} على «${X.A.get(n.asset)?.name}»`);
    if (!document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) render(true);
  }, 45000);
}

/* ---------- حقول مشتركة ---------- */
export const field = (label, el, hint) => h('label.f', {}, label, el, hint && h('small', {}, hint));
export const input = (id, v = '', o = {}) => h('input', { type: 'text', id, value: v || '', autocomplete: 'off', ...o });
export const area = (id, v = '', o = {}) => { const t = h('textarea', { id, rows: 4, ...o }); t.value = v; return t; };
export const select = (id, opts, v) => h('select', { id }, opts.map(([k, l]) => h('option', { value: k, selected: k === v }, l)));
// اختيار صور مع مصغّرات
export function photoField(label, max = 4) {
  const P = [], box = h('.phs'), f = h('input', { type: 'file', accept: 'image/*', multiple: max > 1, onchange: async () => { for (const x of [...f.files].slice(0, max - P.length)) try { P.push(await shrink(x)); } catch (e) { toast(e.message); } f.value = ''; draw(); } });
  const add = h('label.ph-add', {}, svg('cam'), h('span', {}, label), f);
  const draw = () => box.replaceChildren(...P.map((s, i) => h('span.ph', {}, h('img', { src: 'data:image/jpeg;base64,' + s, alt: `صورة ${i + 1}` }), icon('x', 'حذف الصورة', () => { P.splice(i, 1); draw(); }))), ...(P.length < max ? [add] : [])); draw();
  return { el: box, get: () => P };
}
export const form = (id, submit, ...kids) => { const err = h('p.err', { role: 'alert' }), f = h('form.form.wide-f', { id, novalidate: true, onsubmit: e => { e.preventDefault(); const b = f.querySelector('[type=submit]'); busy(b, async () => { err.textContent = ''; try { await submit(); } catch (x) { err.textContent = x.message; err.scrollIntoView({ block: 'nearest' }); } }); } }, ...kids.slice(0, -1), err, kids.at(-1)); return f; };
export const submitB = (l, ic) => h('button.btn.wide', { type: 'submit' }, ic && svg(ic), l);
export const nav = (title, back, ...end) => h('.nav', {}, icon('back', 'رجوع', () => go(back), '.round'), h('strong', {}, title), end.length ? h('.ha', {}, ...end) : h('.sp'));
export const head = (title, sub, ...acts) => h('.head', {}, h('div', {}, h('h1', {}, title), sub && h('p.hint', {}, sub)), acts.length > 0 && h('.ha', {}, ...acts));
export const errBox = e => h('.card.empty', {}, h('p', {}, e.message));

/* ---------- الدخول ---------- */
export function gate(kind) {
  const tech = kind === 'tech', phone = h('input', { type: 'tel', id: 'phone', autocomplete: 'tel', dir: 'ltr', placeholder: '05xxxxxxxx' }), pw = h('input', { type: 'password', id: 'pw', autocomplete: tech ? 'off' : 'current-password', dir: 'ltr', inputmode: tech ? 'numeric' : null });
  const f = form('login', async () => {
    if (tech) { const r = await api('POST', 'tech/login', { phone: phone.value, pin: pw.value }); ls.set('token', ''); ls.set('tech', r.token); }
    else { const r = await api('POST', 'login', { password: pw.value }, { auth: true }); ls.set('tech', ''); ls.set('token', r.token); }
    X.ready = false; const next = sessionStorageGet(); go(next || (tech ? 'am' : ''));
  }, tech && field('رقم الجوال', phone), field(tech ? 'الرمز' : 'كلمة المرور', pw, tech ? (DEMO ? 'للتجربة: 0500000001 والرمز 123456' : 'رمز من 6 أرقام تعطيك إياه الإدارة') : 'نفس كلمة مرور نظام التوقيع'), submitB('دخول'));
  show(h('.bar'), demoBar(), h('.gate', {}, h('.gate-b', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), h('h1', {}, tech ? 'أوامر العمل بين يديك في الموقع' : 'كل أنظمة توتال من مكان واحد')), h('.gate-f', {}, h('h2', {}, tech ? 'دخول الفني' : 'دخول الإدارة'), f), h('button.link-b', { type: 'button', onclick: () => tech ? DEMO ? go('') : gate('admin') : go('tech') }, tech ? 'دخول الإدارة' : 'أنا فني، أدخل برقم الجوال')));
}
let nextUrl = ''; export const remember = x => { nextUrl = x; }; const sessionStorageGet = () => { const n = nextUrl; nextUrl = ''; return n; };
export async function logout() {
  if (!await ask('تسجيل الخروج؟', 'ستحتاج إلى الدخول من جديد على هذا الجهاز.', 'خروج')) return; const t = ls.get('token');
  await (t ? api('POST', 'logout', null, { auth: true }) : api('POST', 'tech/logout')).catch(() => {}); ls.set('token', ''); ls.set('tech', ''); X.ready = false; X.me = null; go(''); 
}
export const theme = () => { const cur = ls.get('theme') || 'light', s = sheet('المظهر', h('.seg', { role: 'tablist' }, [['light', 'فاتح'], ['dark', 'داكن'], ['auto', 'حسب الجهاز']].map(([k, l]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === cur), onclick: () => { ls.set('theme', k); window.__theme = k; window.setTheme(); s.close(); } }, l)))); };
