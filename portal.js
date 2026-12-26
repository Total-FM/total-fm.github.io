import { DEMO, api, app, ask, btn, busy, demoBar, h, icon, line, ls, sheet, show, svg, toast } from './ui.js?v=2ab8162a';
import { SYSTEMS } from './systems.js?v=2ab8162a';
import { X, area, errBox, field, form, go, input, isOpen, load, logout, ordersN, submitB, theme, waitUI } from './common.js?v=2ab8162a';

const ICONS = ['grid', 'wrench', 'pen', 'users', 'docs', 'sheet', 'chart', 'money', 'truck', 'car', 'home', 'badge', 'clock', 'shield', 'leaf', 'chat', 'cam', 'box'];
let extra = [];
export async function portal() {
  if (!X.ready) waitUI(); await load(); if (X.me.role === 'tech') return go('am'); extra = await api('GET', 'systems'); draw();
}
function draw() {
  const n = X.orders.filter(isOpen).length, note = { assets: n ? `${ordersN(n)} ${n > 2 && n < 11 ? 'مفتوحة' : n === 2 ? 'مفتوحان' : 'مفتوح'}` : 'لا أوامر مفتوحة' };
  const tile = s => { const inn = [h('span.sys-i', {}, svg(s.icon)), h('strong', {}, s.name), h('small', {}, note[s.id] || s.sub || '')]; return s.open ? h('a.sys', { href: '#' + s.open }, inn) : h('a.sys', { href: s.url, target: !DEMO && s.url.startsWith(location.origin) ? null : '_blank', rel: 'noopener' }, inn); };
  const own = s => { const t = tile(s); return h('.sys-w', {}, t, icon('more', `خيارات ${s.name}`, () => edit(s), '.sys-m')); };
  show(h('.pbar'), demoBar(), h('header.ptop', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), icon('gear', 'الإعدادات', settings, '.round')),
    h('main.portal', {}, h('.pintro', {}, h('h1', {}, 'بوابة أنظمة توتال'), h('p', {}, 'اختر النظام للدخول إليه.')),
      h('nav.sysg', { 'aria-label': 'الأنظمة' }, SYSTEMS.map(tile), extra.map(own), h('button.sys.add', { type: 'button', onclick: () => edit() }, h('span.sys-i', {}, svg('plus')), h('strong', {}, 'إضافة نظام'), h('small', {}, 'رابط واسم وأيقونة')))),
    h('footer.pfoot', {}, h('span', {}, 'توتال لإدارة المرافق · سكني - مكتبي - تجاري'), h('span', { dir: 'ltr' }, 'www.totalfm.co  |  9200 33108')), h('.bar'));
  document.title = 'بوابة توتال';
}
function edit(s) {
  let ic = s?.icon || 'grid'; const name = input('sname', s?.name, { maxlength: 40 }), sub = input('ssub', s?.sub, { maxlength: 60 }), url = input('surl', s?.url, { dir: 'ltr', inputmode: 'url', placeholder: 'https://' });
  const pick = h('.icp', { role: 'radiogroup', 'aria-label': 'الأيقونة' }, ICONS.map(k => h('button', { type: 'button', role: 'radio', 'aria-label': k, 'aria-checked': String(k === ic), onclick: e => { ic = k; for (const b of pick.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); } }, svg(k))));
  const put = async list => { extra = await api('PUT', 'systems', { list }); d.close(); draw(); };
  const d = sheet(s ? 'تعديل النظام' : 'إضافة نظام إلى البوابة', form('sys', () => { const n = { id: s?.id, name: name.value, sub: sub.value, url: url.value.trim(), icon: ic }; return put(s ? extra.map(x => x.id === s.id ? n : x) : [...extra, n]); },
    field('اسم النظام', name), field('رابط النظام', url), field('وصف قصير (اختياري)', sub), h('div.f', {}, 'الأيقونة', pick), h('.rowb', {}, submitB(s ? 'حفظ' : 'إضافة'), s && btn('إزالة', async () => { if (await ask('إزالة النظام من البوابة؟', 'يختفي المربع فقط، ولا يتأثر النظام نفسه.', 'إزالة', true)) put(extra.filter(x => x.id !== s.id)).catch(e => toast(e.message)); }, 'red'))));
}
const settings = () => { const d = sheet('الإعدادات', h('.menu', {}, h('button', { type: 'button', onclick: () => { d.close(); theme(); } }, svg('eye'), 'المظهر: فاتح أو داكن'), DEMO ? h('button', { type: 'button', onclick: () => { d.close(); go('tech'); } }, svg('users'), 'تجربة دخول الفني') : h('button.del', { type: 'button', onclick: () => { d.close(); logout(); } }, svg('out'), 'تسجيل الخروج'))); };
