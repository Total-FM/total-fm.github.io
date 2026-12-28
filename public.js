// الصفحة التي تفتح عند مسح باركود الأصل
import { DEMO, api, btn, sheet, demoBar, fail, h, icon, pic, row, show, svg, toast, token, ls } from './ui.js?v=d81aa550';
import { CAT, COND } from './kinds.js?v=d81aa550';
import { ago, area, catTile, cond, date, field, form, go, input, ownChip, photoField, remember, select, submitB } from './common.js?v=d81aa550';
const wrap = (...k) => show(h('.bar'), demoBar(), h('.ptag-top', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' })), ...k, h('footer.pfoot.one', {}, h('span', {}, 'توتال لإدارة المرافق'), h('a', { href: 'tel:920033108', dir: 'ltr' }, '9200 33108')), h('.bar'));
export async function assetTag(code) {
  show(h('.bar'), h('.boot', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }), h('span.spin')));
  let a; try { a = await api('GET', 'a/' + code); } catch (e) { return fail(e, () => assetTag(code), [h('.bar'), h('.ptag-top', {}, h('img', { src: 'logo-color.svg', alt: 'توتال لإدارة المرافق' }))]); }
  document.title = a.name + ' · توتال'; let me = null; if (token() || DEMO) me = (await api('GET', 'me').catch(() => ({}))).me;
  const staff = async to => { if (!me) { remember('a-' + code); return go('tech'); } try { const { id } = await api('GET', `a/${code}/id`); go((to === 'new' ? 'am-new-' : 'am-asset-') + id); } catch (e) { toast(e.message); } };
  wrap(h('main.narrow.tagp', {}, h('.card.tagc', {}, a.photo && pic(`a/${code}/photo`, a.name, '.tagimg'), h('.tagh', {}, !a.photo && catTile(a.cat, '.big'), h('div', {}, h('h1', {}, a.name), h('p.hint', {}, CAT[a.cat][0])), !a.gone && cond(a.cond)), a.own && h('.owns', {}, ownChip(a.own)),
    h('dl', {}, row('رقم الأصل', h('bdi', {}, a.tag)), row('الموقع', a.site), row('المكان', a.place), row('آخر صيانة', a.lastFix && date(a.lastFix)))),
    a.gone && h('.warn', {}, 'هذا الأصل خارج السجل، ولا تُستقبل عليه بلاغات. للاستفسار اتصل على 920033108.'), a.own === 'total' && !a.gone && h('p.hint', {}, 'هذا الأصل ملك لشركة توتال لإدارة المرافق. إذا وجدته في غير مكانه، فاتصل على 920033108.'),
    a.open.length > 0 && h('.warn', {}, a.open.length === 1 ? `يوجد بلاغ مفتوح رقم ${a.open[0].no}، سُجّل ${ago(a.open[0].created)}${a.open[0].state === 'progress' ? '، والعمل عليه جارٍ' : ''}.` : `يوجد ${a.open.length === 2 ? 'بلاغان مفتوحان' : 'عدة بلاغات مفتوحة'} على هذا الأصل، وفريق توتال على علم بها.`),
    !a.gone && btn('الإبلاغ عن مشكلة', () => report(code, a), 'wide', 'alert'), me && !a.gone && btn('تأكيد الجرد', () => jard(code, a), 'wide.sec', 'check'), btn(me ? 'فتح سجل الأصل' : 'دخول الفني', () => staff(), 'wide.sec', me ? 'docs' : 'lock'), me && !a.gone && btn('أمر عمل جديد', () => staff('new'), 'wide.sec', 'wrench')));
}
// الجرد وقوفًا عند الأصل: مسح الباركود ثم تأكيد
function jard(code, a) {
  const c = select('ccond', Object.entries(COND), a.cond), t = input('cnote', '', { maxlength: 300 }), s = sheet('تأكيد الجرد', h('p.hint', {}, `أكّد أن «${a.name}» موجود في: ${[a.site, a.place].filter(Boolean).join('، ')}.`), form('checkf', async () => { const { id } = await api('GET', `a/${code}/id`); await api('POST', `assets/${id}/check`, { cond: c.value, note: t.value }); s.close(); await assetTag(code); toast('سُجّل الجرد'); }, field('حالة الأصل الآن', c), field('ملاحظة (اختياري)', t), submitB('الأصل موجود', 'check')));
}
function report(code, a) {
  const text = area('rtext', '', { rows: 4, maxlength: 1500, placeholder: 'مثال: الماء يتسرب من أسفل المضخة' }), name = input('rname', ls.get('rname'), { autocomplete: 'name', maxlength: 60 }), phone = h('input', { type: 'tel', id: 'rphone', dir: 'ltr', autocomplete: 'tel', value: ls.get('rphone') || '', placeholder: '05xxxxxxxx' }), ph = photoField('أضف صورة', 3), urgent = h('input', { type: 'checkbox', id: 'rurgent' });
  wrap(h('main.narrow.tagp', {}, h('.nav', {}, icon('back', 'رجوع', () => assetTag(code), '.round'), h('strong', {}, 'الإبلاغ عن مشكلة'), h('.sp')), h('.card.pad-c', {}, h('.mini', {}, catTile(a.cat), h('span.tx', {}, h('strong', {}, a.name), h('small', {}, `${a.tag} · ${a.site}`))),
    form('report', async () => { const r = await api('POST', `a/${code}/report`, { text: text.value, name: name.value, phone: phone.value, urgent: urgent.checked, photos: ph.get() }); ls.set('rname', name.value.trim()); ls.set('rphone', phone.value.trim()); done(code, a, r.no); },
      field('ما المشكلة؟', text), h('div.f', {}, 'صور (اختياري)', ph.el), field('اسمك', name), field('جوالك (اختياري)', phone, 'نستخدمه فقط للتواصل معك بخصوص هذا البلاغ'), h('label.ck', {}, urgent, h('span', {}, 'حالة عاجلة، مثل تسريب ماء أو خطر على السكان')), submitB('إرسال البلاغ', 'send')))));
  text.focus({ preventScroll: true }); scrollTo(0, 0);
}
const done = (code, a, no) => wrap(h('.hero', {}, h('.mark', {}, svg('check')), h('h1', {}, 'وصل بلاغك إلى توتال'), h('p', {}, `رقم البلاغ ${no}. احتفظ به للمتابعة على الرقم 920033108.`)), h('main.narrow', {}, h('dl', {}, row('رقم البلاغ', h('bdi', {}, no)), row('الأصل', a.name), row('الموقع', a.site)), btn('العودة لصفحة الأصل', () => assetTag(code), 'wide.sec')));
