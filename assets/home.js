/* Homepage product tour: tabs, arrows, swipe and keyboard. */
(() => {
  const root = document.querySelector('[data-tour]'); if (!root) return;
  const tabs = [...root.querySelectorAll('.tour-tab')], track = root.querySelector('.tour-track'), slides = [...root.querySelectorAll('.tour-slide')];
  const title = root.querySelector('[data-tour-title]'), sub = root.querySelector('[data-tour-sub]'), text = root.querySelector('[data-tour-text]'), dots = root.querySelector('.tour-dots');
  dots.innerHTML = slides.map(() => '<i></i>').join('');
  let i = 0;
  const go = n => {
    i = (n + slides.length) % slides.length;
    track.style.transform = `translateX(${-100 * i}%)`;
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    slides.forEach((s, k) => s.setAttribute('aria-hidden', String(k !== i)));
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    const s = slides[i].dataset; sub.textContent = s.sub; title.textContent = s.title; text.textContent = s.text;
  };
  tabs.forEach((t, k) => t.addEventListener('click', () => go(k)));
  root.querySelector('.tour-tabs').addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(i + (e.key === 'ArrowRight' ? 1 : -1)); tabs[i].focus(); }
  });
  root.querySelector('.tour-prev').addEventListener('click', () => go(i - 1));
  root.querySelector('.tour-next').addEventListener('click', () => go(i + 1));
  let x0 = null;
  track.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  track.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); x0 = null; });
  go(0);
})();
