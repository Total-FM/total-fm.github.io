// ملصقات الباركود وتقرير الإغلاق: تُرسم على لوحة ثم تُحفظ PDF، فيظهر العربي صحيحًا على أي جهاز
import { h, picUrl, save, when } from './ui.js?v=d81aa550';
import { matrix as qr } from './lib/qr.js?v=d81aa550';
import { CAT, COND } from './kinds.js?v=d81aa550';
import { X as DB, link, span } from './common.js?v=d81aa550';
export const matrix = qr;
const NAVY = '#172A7E', TEAL = '#00B6AD', SKY = '#00AEEF', INK = '#1B2340', GREY = '#5B6484', LINE = '#DCE2F0', SOFT = '#EEF2FA';
let logo; const getLogo = () => logo ||= fetch(new URL('./logo-color.svg', document.baseURI)).then(r => r.text()).then(t => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(t.replace('<svg ', '<svg width="2336" height="355" ')))); }));
const fonts = () => Promise.all(['400', '500', '700'].map(w => document.fonts.load(`${w} 40px Tajawal`, 'توتال 123')));
const R = 1168.17 / 177.4;

// PDF بسيط: كل صفحة صورة واحدة. المقاسات بالمليمتر
function pdf(pages) {
  const E = new TextEncoder(), out = [], off = []; let n = 0; const put = x => { const u = typeof x === 'string' ? E.encode(x) : x; out.push(u); n += u.length; }, obj = (i, ...x) => { off[i] = n; put(`${i} 0 obj\n`); x.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'); const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' '); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${kids}]>>`);
  pages.forEach(({ jpg, w, h, mw, mh }, i) => { const a = 3 + i * 3, W = (mw * 72 / 25.4).toFixed(2), H = (mh * 72 / 25.4).toFixed(2), c = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`; obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`); obj(a + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`); obj(a + 2, `<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`, jpg, '\nendstream'); });
  const x = n, k = 3 + pages.length * 3; put(`xref\n0 ${k}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${k}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  const u = new Uint8Array(n); let p = 0; for (const o of out) { u.set(o, p); p += o.length; } return u;
}
const canvas = (mw, mh, dpmm) => { const c = h('canvas', { width: Math.round(mw * dpmm), height: Math.round(mh * dpmm) }), g = c.getContext('2d'); g.scale(dpmm, dpmm); g.fillStyle = '#fff'; g.fillRect(0, 0, mw, mh); g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; return [c, g]; };
const page = async (c, mw, mh) => ({ jpg: await new Promise(r => c.toBlob(async b => r(new Uint8Array(await b.arrayBuffer())), 'image/jpeg', .93)), w: c.width, h: c.height, mw, mh });
const font = (g, s, w = 400, c = INK) => { g.font = `${w} ${s}px Tajawal`; g.fillStyle = c; };
const bar = (g, x, y, w, t) => { const p = [[NAVY, .5], [TEAL, .3], [SKY, .2]]; let r = x + w; for (const [c, k] of p) { g.fillStyle = c; g.fillRect(r - w * k, y, w * k + .02, t); r -= w * k; } };
function wrap(g, t, w) { const out = []; for (const para of String(t).split('\n')) { let l = ''; for (let word of para.split(/\s+/)) { while (g.measureText(word).width > w) { let k = word.length; while (k > 1 && g.measureText(word.slice(0, k)).width > w) k--; if (l) { out.push(l); l = ''; } out.push(word.slice(0, k)); word = word.slice(k); } const q = l ? l + ' ' + word : word; if (g.measureText(q).width > w && l) { out.push(l); l = word; } else l = q; } out.push(l); } return out; }
const fit = (g, t, w, s, wt, c, n) => { for (; s > 2; s -= .15) { font(g, s, wt, c); const l = wrap(g, t, w); if (l.length <= n) return [l, s]; } return [wrap(g, t, w).slice(0, n), s]; };

function label(g, a, x, y, w, hh, L) {
  g.strokeStyle = LINE; g.lineWidth = .2; g.beginPath(); g.roundRect(x, y, w, hh, 2.5); g.stroke();
  const q = 34, qx = x + 4, qy = y + 5, M = qr(link(a)), n = M.length, u = q / n; g.fillStyle = '#0B1440'; M.forEach((r, j) => r.forEach((v, i) => { if (v) g.fillRect(qx + i * u, qy + j * u, u + .012, u + .012); }));
  g.textAlign = 'center'; font(g, 3.7, 700, NAVY); g.direction = 'ltr'; g.fillText(a.tag, qx + q / 2, qy + q + 4.4); g.direction = 'rtl'; g.textAlign = 'right';
  const r = x + w - 5, tw = w - q - 14, lw = 34; g.drawImage(L, r - lw, y + 6, lw, lw / R);
  const [l, s] = fit(g, a.name, tw, 5, 700, NAVY, 2); let ty = y + 18.4; for (const t of l) { g.fillText(t, r, ty); ty += s * 1.25; }
  const [l2, s2] = fit(g, a.site + (a.place ? '، ' + a.place : ''), tw, 3.1, 400, GREY, 2); for (const t of l2) { g.fillText(t, r, ty); ty += s2 * 1.35; }
  const own = a.own === 'total', ot = own ? 'ملك توتال لإدارة المرافق' : 'تحت صيانة توتال'; font(g, 3.1, 700); const ow = g.measureText(ot).width + 4; g.fillStyle = own ? NAVY : '#D9F4F2'; g.beginPath(); g.roundRect(r - ow, y + hh - 14.6, ow, 4.9, 1.2); g.fill(); g.fillStyle = own ? '#fff' : '#00615C'; g.fillText(ot, r - 2, y + hh - 11.1);
  font(g, 3.1, 500, INK); g.fillText('امسح للإبلاغ عن مشكلة', r, y + hh - 5.6); bar(g, x + 4, y + hh - 2.4, w - 8, .8);
}
export async function labels(list, one) {
  const [L] = await Promise.all([getLogo(), fonts()]), P = [];
  if (one) { for (const a of list) { const [c, g] = canvas(90, 50, 16); label(g, a, .3, .3, 89.4, 49.4, L); P.push(await page(c, 90, 50)); } return save(pdf(P), `باركود ${list[0].tag} ${list[0].name}`); }
  for (let i = 0; i < list.length; i += 10) { const [c, g] = canvas(210, 297, 11.8); list.slice(i, i + 10).forEach((a, k) => label(g, a, k % 2 ? 13 : 107, 13.5 + Math.floor(k / 2) * 54, 90, 50, L)); P.push(await page(c, 210, 297)); }
  return save(pdf(P), `ملصقات الباركود (${list.length})`);
}
export async function report(o, a, T) {
  const [L] = await Promise.all([getLogo(), fonts()]), d = o.done, ct = DB.C.get(a.contract), P = []; let c, g, y; const X = 195, W = 180, load = async ks => Promise.all((ks || []).map(async k => { const i = new Image(); i.src = await picUrl(`orders/${o.id}/photo/${k}`); await i.decode(); return i; }));
  const foot = () => { bar(g, 0, 294, 210, 3); font(g, 3, 400, GREY); g.textAlign = 'center'; g.direction = 'ltr'; g.fillText(`www.totalfm.co  |  BD@TOTALFM.CO  |  +966 9200 33108  |  ${P.length + 1}`, 105, 290); g.direction = 'rtl'; g.textAlign = 'right'; };
  const start = () => { [c, g] = canvas(210, 297, 8); font(g, 3.3, 700, NAVY); g.fillText('تقرير إغلاق أمر عمل', X, 12); g.textAlign = 'left'; font(g, 3, 400, GREY); g.fillText('توتال لإدارة المرافق · سكني - مكتبي - تجاري', 15, 12); g.textAlign = 'right'; g.fillStyle = LINE; g.fillRect(15, 15, W, .25); y = 24; };
  const end = async () => { foot(); P.push(await page(c, 210, 297)); }, need = async k => { if (y + k > 282) { await end(); start(); } };
  start(); g.drawImage(L, 15, 21, 46, 46 / R); font(g, 3.6, 500, TEAL); g.fillText(a.site || '', X, y + 1); font(g, 8, 700, NAVY); g.fillText(`أمر العمل ${o.no}`, X, y + 11); bar(g, X - 60, y + 15, 60, 1); y += 26;
  const h2 = async t => { await need(18); font(g, 4.8, 700, NAVY); g.fillText(t, X, y); y += 4; };
  const rows = async r => { r = r.filter(x => x[1]); for (const [k, v] of r) { font(g, 3.7, 500); const l = wrap(g, v, 126), hh = l.length * 5.4 + 4; await need(hh); g.fillStyle = SOFT; g.fillRect(X - 44, y, 44, hh); g.strokeStyle = LINE; g.lineWidth = .2; g.strokeRect(15, y, W, hh); font(g, 3.6, 500, NAVY); g.fillText(k, X - 3, y + 5.9); font(g, 3.7, 400); l.forEach((t, i) => g.fillText(t, X - 48, y + 5.9 + i * 5.4)); y += hh; } y += 10; };
  const block = async (t, s) => { await h2(t); font(g, 4, 400); for (const l of wrap(g, s, W - 10)) { await need(7); g.fillStyle = TEAL; g.fillRect(X - .8, y, .8, 6.6); font(g, 4, 400); g.fillText(l, X - 5, y + 4.7); y += 6.6; } y += 9; };
  const imgs = async I => { if (!I.length) return; const w = 57, hh = 38; await need(hh + 13); await h2('صور العمل'); for (let i = 0; i < I.length; i += 3) { await need(hh + 7); I.slice(i, i + 3).forEach(([m, t], k) => { const x = X - w - k * (w + 4.5), z = Math.max(w / m.width, hh / m.height), sw = w / z, sh = hh / z; g.drawImage(m, (m.width - sw) / 2, (m.height - sh) / 2, sw, sh, x, y, w, hh); font(g, 3.2, 500, GREY); g.fillText(t, x + w, y + hh + 4.4); }); y += hh + 8; } };
  await h2('بيانات الأصل'); await rows([['الأصل', `${a.name}${a.tag ? `، رقم ${a.tag}` : ''}`], ['النوع', CAT[a.cat]?.[0]], ['الملكية', a.own === 'total' ? 'ملك توتال لإدارة المرافق' : ct && `${ct.client}، ${ct.name}`], ['العهدة مع', a.keeper], ['الموقع', [a.site, a.place].filter(Boolean).join('، ')]]);
  await block('المشكلة', o.text); await block('ما تم معالجته', d.fix);
  await h2('تفاصيل العمل'); await rows([['سُجّل', `${when(o.created)}${o.urgent ? '، عاجل' : ''}`], ['أُغلق', when(d.at)], ['مدة المعالجة', span(d.at - o.created)], ['الفني', T?.name !== d.by && T?.name], ['أغلقه', d.by], ['قطع ومواد', d.parts], ['التكلفة', d.cost != null && `${d.cost.toLocaleString('en')} ريال`], ['حالة الأصل', COND[d.after]]]);
  await imgs([...(await load(o.photos)).map(m => [m, 'قبل المعالجة']), ...(await load(d.photos)).map(m => [m, 'بعد المعالجة'])]); await end(); return save(pdf(P), `تقرير ${o.no} ${a.name}`);
}
