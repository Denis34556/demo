(() => {
  const S = window.SITE;
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const TYPES = { scratch: 'Царапина', dent: 'Вмятина', crack: 'Трещина', rust: 'Ржавчина', chip: 'Скол', replace: 'Замена' };
  const rub = (n) => `от ${n.toLocaleString('ru-RU')} ₽`;
  const el = (tag, props = {}, ...kids) => {
    const n = Object.assign(document.createElement(tag), props);
    n.append(...kids);
    return n;
  };

  // --- схема повреждений ---
  const picked = new Map(); // деталь -> вид повреждения
  const list = $('[data-picked]');
  const hint = $('[data-hint]');
  const priceOf = (id) => S.prices[S.parts[id][0]][picked.get(id)];
  const sum = () => [...picked.keys()].reduce((a, id) => a + priceOf(id), 0);

  function row(id) {
    const [group, name] = S.parts[id];
    const price = el('b', { textContent: rub(priceOf(id)) });
    const select = el('select', { ariaLabel: `${name}: вид повреждения` });
    for (const t of Object.keys(S.prices[group])) select.append(el('option', { value: t, textContent: TYPES[t] || t, selected: t === picked.get(id) }));
    select.onchange = () => { picked.set(id, select.value); price.textContent = rub(priceOf(id)); totals(); };
    const del = el('button', { type: 'button', textContent: '×', ariaLabel: `Убрать: ${name}` });
    del.onclick = () => toggle(id);
    const li = el('li', {}, el('span', { textContent: name }), select, price, del);
    li.dataset.row = id;
    return li;
  }
  function totals() {
    const any = picked.size > 0;
    $('[data-empty]').hidden = any;
    $('[data-total]').hidden = !any;
    $('[data-total-note]').hidden = !any;
    if (any) $('[data-sum]').textContent = rub(sum());
  }
  function toggle(id) {
    const on = !picked.has(id);
    if (on) {
      picked.set(id, Object.keys(S.prices[S.parts[id][0]])[0]);
      list.append(row(id));
    } else {
      picked.delete(id);
      $(`[data-row="${id}"]`).remove();
    }
    $(`[data-part="${id}"]`).setAttribute('aria-pressed', on);
    hint.textContent = on ? S.parts[id][1] : 'Нажмите на деталь';
    totals();
  }
  for (const p of $$('.part')) {
    const id = p.dataset.part;
    p.addEventListener('click', () => toggle(id));
    p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(id); } });
    p.addEventListener('mouseenter', () => { hint.textContent = S.parts[id][1]; });
    p.addEventListener('focus', () => { hint.textContent = S.parts[id][1]; });
  }

  // #pick=bumper-f,door-f-l отмечает детали сразу: для скриншотов и ссылок.
  const pick = /pick=([\w,-]+)/.exec(location.hash);
  if (pick) {
    for (const id of pick[1].split(',')) if (S.parts[id] && $(`[data-part="${id}"]`) && !picked.has(id)) toggle(id);
  }

  // --- до и после ---
  for (const c of $$('.compare')) {
    const r = $('input', c);
    r.addEventListener('input', () => c.style.setProperty('--pos', `${r.value}%`));
  }

  // --- фото ---
  const MAX = 6;
  const MAX_MB = 15;
  let photos = []; // { file, url }
  const thumbs = $('[data-thumbs]');
  const input = $('[data-files]');
  const drop = $('.drop');
  const fail = (key, text) => { const n = $(`[data-err="${key}"]`); n.textContent = text || ''; n.hidden = !text; };

  function showThumbs() {
    thumbs.replaceChildren(...photos.map((p, i) => {
      const del = el('button', { type: 'button', textContent: '×', ariaLabel: `Убрать фото ${i + 1}` });
      del.onclick = () => { URL.revokeObjectURL(p.url); photos = photos.filter((x) => x !== p); fail('files'); showThumbs(); };
      return el('li', {}, el('img', { src: p.url, alt: `Фото ${i + 1}` }), del);
    }));
  }
  function addFiles(files) {
    let msg = '';
    for (const file of files) {
      if (!file.type.startsWith('image/')) { msg = `«${file.name}» не похож на фото.`; continue; }
      if (file.size > MAX_MB * 1024 * 1024) { msg = `«${file.name}» больше ${MAX_MB} МБ. Выберите снимок поменьше.`; continue; }
      if (photos.length >= MAX) { msg = `Можно добавить не больше ${MAX} фото.`; break; }
      photos.push({ file, url: URL.createObjectURL(file) });
    }
    fail('files', msg);
    showThumbs();
  }
  input.addEventListener('change', () => { addFiles([...input.files]); input.value = ''; });
  for (const t of ['dragover', 'dragleave', 'drop']) {
    drop.addEventListener(t, (e) => {
      e.preventDefault();
      drop.classList.toggle('over', t === 'dragover');
      if (t === 'drop') addFiles([...e.dataTransfer.files]);
    });
  }

  // --- заявка ---
  const form = $('[data-form]');
  const done = $('[data-done]');

  function validate() {
    const digits = form.phone.value.replace(/\D/g, '');
    const badPhone = digits.length < 10 || digits.length > 15;
    const badAgree = !form.agree.checked;
    form.phone.setAttribute('aria-invalid', badPhone);
    form.agree.setAttribute('aria-invalid', badAgree);
    fail('phone', badPhone && 'Укажите номер полностью, чтобы мы могли ответить.');
    fail('agree', badAgree && 'Без согласия мы не можем принять заявку.');
    if (badPhone) form.phone.focus(); else if (badAgree) form.agree.focus();
    return !badPhone && !badAgree;
  }
  const damages = () => [...picked].map(([id, t]) => `${S.parts[id][1]}: ${(TYPES[t] || t).toLowerCase()}`);

  // В демо показываем владельцу, какое сообщение он получит.
  function preview() {
    const f = form;
    const items = damages();
    const msg = el('div', { className: 'msg' }, el('h4', { textContent: 'Новая заявка с сайта' }));
    if (items.length) {
      msg.append(el('ul', {}, ...items.map((t) => el('li', { textContent: t }))));
      msg.append(el('p', { textContent: `Ориентир на сайте: ${rub(sum())}` }));
    }
    const lines = [
      f.car.value.trim() && `Машина: ${f.car.value.trim()}`,
      `Клиент: ${[f.name.value.trim(), f.phone.value.trim()].filter(Boolean).join(', ')}`,
      `Как ответить: ${f.contact.value}`,
      f.comment.value.trim() && `Комментарий: ${f.comment.value.trim()}`,
      `Фото: ${photos.length || 'нет'}`,
    ].filter(Boolean);
    msg.append(...lines.map((t) => el('p', { textContent: t })));
    if (photos.length) msg.append(el('ul', { className: 'thumbs' }, ...photos.map((p) => el('li', {}, el('img', { src: p.url, alt: '' })))));
    return msg;
  }
  function finish() {
    const again = el('button', { type: 'button', className: 'link', textContent: 'Заполнить ещё раз' });
    again.onclick = () => { done.hidden = true; form.hidden = false; form.phone.focus(); };
    done.replaceChildren(...(S.demo
      ? [el('h3', { textContent: 'Вот что получит владелец' }), el('p', { textContent: 'Такая заявка сразу придёт в рабочий чат. В демо она никуда не отправлена.' }), preview(), again]
      : [el('h3', { textContent: 'Заявка принята' }), el('p', { textContent: `Мастер посмотрит фото и свяжется с вами. Если срочно, звоните: ${S.phone}` })]));
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    $('#request').scrollIntoView();
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    fail('send');
    if (!validate()) return;
    if (S.demo) return finish();
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    try {
      const body = new FormData(form); // поле website - ловушка для ботов, проверяется на сервере
      body.append('damages', damages().join('\n'));
      body.append('estimate', picked.size ? sum() : '');
      for (const p of photos) body.append('photos', p.file, p.file.name);
      const res = await fetch(S.endpoint, { method: 'POST', body });
      if (!res.ok) throw new Error(res.status);
      finish();
    } catch {
      fail('send', `Не получилось отправить. Попробуйте ещё раз или позвоните: ${S.phone}`);
    } finally {
      btn.disabled = false;
    }
  });
})();
