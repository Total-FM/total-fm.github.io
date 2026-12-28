import './touch.js?v=d81aa550';
import { fail, ls, toast } from './ui.js?v=d81aa550';
import { X, gate, remember, stopPoll } from './common.js?v=d81aa550';
import { portal } from './portal.js?v=d81aa550';
import { am } from './am.js?v=d81aa550';
import { assetTag } from './public.js?v=d81aa550';

// العناوين: بلا شيء = البوابة، #am = نظام الأصول، #a-رمز = صفحة الباركود، #tech = دخول الفني
async function route() {
  stopPoll(); document.querySelectorAll('dialog').forEach(d => d.close()); const x = location.hash.slice(1);
  try { if (/^a-/.test(x)) await assetTag(x.slice(2)); else if (x === 'tech') gate('tech'); else if (/^am(-|$)/.test(x)) await am(x); else await portal(); }
  catch (e) {
    if (e.status === 401) { const wasTech = !!ls.get('tech') || /^am-order-/.test(x); ls.set('token', ''); ls.set('tech', ''); X.ready = false; remember(x); return gate(wasTech ? 'tech' : 'admin'); }
    console.error(e); fail(e.status || e.net ? e : new Error('حدث خطأ غير متوقع'), route);
  }
}
addEventListener('hashchange', route); route();
