const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/XLNJ34S89A';
const TG_LINK = 'https://t.me/Penechko_doctor';
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = v => Math.min(1, Math.max(0, v));

  // круг в первом экране: части ставятся по нажатию, кнопка собирает или рассыпает
  const hero = $('#heroStack'), shake = $('#shake'), pieces = $$('.disc', hero);
  const done = () => pieces.every(d => d.style.getPropertyValue('--p') === '1');
  const check = () => {
    const all = done();
    hero.style.setProperty('--ax', all ? 1 : 0);
    hero.classList.toggle('whole', all);
    shake.textContent = all ? 'Рассыпать и собрать самой' : 'Собрать круг';
  };
  const put = (d, v) => { d.style.setProperty('--p', v); check(); };
  pieces.forEach(d => d.addEventListener('click', () => put(d, 1)));
  shake.addEventListener('click', () => {
    if (done()) pieces.forEach(d => put(d, 0));
    else pieces.slice().reverse().forEach((d, k) => setTimeout(() => put(d, 1), reduce ? 0 : k * 160));
  });
  if (reduce) pieces.forEach(d => put(d, 1));

  const sc = $('#steps'), st = $('#sceneStack');
  if (!reduce && innerHeight > 560) {
    document.documentElement.classList.add('on-js');
    const steps = $$('#stepList .step'), discs = $$('.disc', st).reverse();
    const upd = () => {
      const r = sc.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
      const i = Math.min(3, Math.floor(p * 4));
      steps.forEach((s, k) => s.classList.toggle('on', k === i));
      if (r.top < innerHeight * .5 && r.bottom > innerHeight * .5) sc.dataset.i = i; else delete sc.dataset.i;
      discs.forEach((d, k) => {
        d.style.setProperty('--p', clamp((p * 4 - k) * 1.8));
        d.classList.toggle('lit', k <= i); d.classList.toggle('now', k === i && p < .97);
      });
      st.style.setProperty('--ax', clamp(p * 1.1));
    };
    addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  } else {
    $$('.disc', st).forEach(d => { d.style.setProperty('--p', 1); d.classList.add('lit'); });
    st.style.setProperty('--ax', 1);
  }

  const btns = $$('#trapList button');
  const marked = () => btns.filter(b => b.getAttribute('aria-pressed') === 'true');
  btns.forEach(b => b.addEventListener('click', () => {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
    const n = marked().length;
    $('#trapRes').textContent = n ? 'Отмечено ' + n + ' из 7. ' + (n < 3 ? 'С этого уже можно начать разговор.' : 'Не нужно решать всё сразу: важно понять, с чего начать.') : 'Пока ничего не отмечено.';
  }));
  $('#trapBtn').addEventListener('click', () => {
    const m = marked(); if (m.length) $('#comment').value = 'Мне знакомо: ' + m.map(b => b.textContent).join(', ');
  });
  $$('[data-svc]').forEach(a => a.addEventListener('click', () => { $('#svc').value = a.dataset.svc; }));

  const form = $('#leadForm');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button[type="submit"]', form), msg = $('#msg');
    const data = Object.fromEntries(new FormData(form));
    if (data._gotcha) return;
    if (!data.name.trim() || !data.contact.trim()) { msg.textContent = 'Укажите имя и телефон или Telegram.'; return; }
    if (!form.consent.checked) { msg.textContent = 'Отметьте согласие на обработку персональных данных.'; return; }
    data.phone = data.contact;
    data.comment = 'Услуга: ' + data.service + (data.comment ? '. ' + data.comment : '');
    delete data.consent;
    btn.disabled = true; btn.textContent = 'Отправляем...'; msg.textContent = '';
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      msg.textContent = 'Заявка отправлена. Я свяжусь с вами.'; form.reset();
    } catch (err) {
      msg.textContent = 'Заявка не ушла автоматически. ';
      const a = document.createElement('a'); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Отправить в Telegram';
      a.href = TG_LINK + '?text=' + encodeURIComponent('Заявка с сайта. ' + data.name + ', ' + data.contact + '. ' + data.comment);
      msg.append(a);
    } finally { clearTimeout(timer); btn.disabled = false; btn.textContent = 'Отправить заявку'; }
  });
})();
