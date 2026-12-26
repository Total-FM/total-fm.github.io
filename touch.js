// تأثير اللمس: يهبط العنصر تحت الإصبع، وتنتشر موجة من مكان اللمس، مع اهتزاز خفيف حيث يدعمه الجوال
const HIT = 'a.sys,button.sys,.btn,.pill,.line,button.met,.fab,.tabbar a,.side nav a,.icon,.link-b,.tabs button,.seg button,.quick button,.menu button,.ph-add,button.ph,button.mini,.icp button,label.ck,.more summary';
const calm = matchMedia('(prefers-reduced-motion: reduce)'); let on = null;
function wave(el, x, y) {
  if (calm.matches || el.matches('label.ck,.more summary,.link-b')) return; if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const r = el.getBoundingClientRect(), dx = x - r.left, dy = y - r.top, d = 2 * Math.hypot(Math.max(dx, r.width - dx), Math.max(dy, r.height - dy)), box = document.createElement('span'), dot = document.createElement('i');
  box.className = 'rp'; box.setAttribute('aria-hidden', 'true'); dot.style.cssText = `width:${d}px;height:${d}px;left:${dx - d / 2}px;top:${dy - d / 2}px`; box.append(dot); el.append(box); setTimeout(() => box.remove(), 620);
}
const press = () => { if (!on || on.shown) return; on.shown = true; on.el.classList.add('tch'); wave(on.el, on.x, on.y); };
const lift = quick => { if (!on) return; clearTimeout(on.t); const { el } = on; on = null; setTimeout(() => el.classList.remove('tch'), quick ? 0 : 110); };
addEventListener('pointerdown', e => {
  if (e.button || !e.isPrimary) return; lift(true); const el = e.target.closest?.(HIT); if (!el || el.disabled) return;
  // الصفوف تنتظر لحظة حتى لا تومض أثناء تمرير القائمة
  on = { el, x: e.clientX, y: e.clientY }; if (e.pointerType === 'touch' && el.matches('.line')) on.t = setTimeout(press, 60); else press();
}, { passive: true });
addEventListener('pointermove', e => { if (on && Math.hypot(e.clientX - on.x, e.clientY - on.y) > 12) lift(true); }, { passive: true });
addEventListener('pointerup', () => { press(); lift(); }, { passive: true }); addEventListener('pointercancel', () => lift(true), { passive: true });
addEventListener('click', e => { if (e.detail && e.target.closest?.(HIT)) try { navigator.vibrate?.(8); } catch { /* غير مدعوم */ } }, true);
