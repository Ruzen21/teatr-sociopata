// Сайт 2: общее для главной и страницы книги.
// Обложки (настоящая / занавес с номером акта / типографская), трилогия списком
// и белые плашки выбора варианта блока (только для показа, на готовом сайте их не будет).
(function(){
  const S = window.SHOP, esc = S.esc;
  const ROMAN = ['I','II','III'];
  const href = b => `kniga.html?id=${b.id}`;

  // Обложка книги: картинка, если есть; красный занавес с цифрой акта, если книга пишется;
  // типографская обложка, если книга вышла, а картинки ещё нет.
  function cv(b, cls){
    cls = cls ? ' '+cls : '';
    if (b.cover) return `<div class="cv${cls}" style="background-image:url('img/${b.cover}')" role="img" aria-label="Обложка книги «${esc(S.name(b))}»"></div>`;
    if (b.status === 'writing') return `<div class="cv curtain${cls}" role="img" aria-label="${esc(b.act)}: занавес закрыт"><span>${ROMAN[b.num-1]}</span></div>`;
    return `<div class="cv gen${cls}" role="img" aria-label="Обложка: ${esc(S.name(b))}"><span>Алексей Швалев</span><b>${esc(S.name(b))}</b><span>${esc(b.genre)}</span></div>`;
  }

  // Строки трилогии. Вся строка ведёт на страницу книги, кнопка покупки открывает окно покупки.
  function films(books, current){
    return books.map(b => {
      let right;
      if (S.canBuy(b)) right = `<b>${S.from(b)}</b><a class="btn" href="#" data-buy="${b.id}">${b.status==='preorder'?'Предзаказ':'Купить'}</a>`;
      else if (b.status === 'print') right = `<span>${b.statusText}</span><span class="arrow">Открыть книгу →</span>`;
      else right = `<span class="mute">${b.statusText}</span><span class="arrow">Что известно →</span>`;
      const name = b.title || 'Занавес закрыт';
      return `<article class="film rise${current===b.id?' is-current':''}"><span class="act">${b.act}</span><h3 class="${b.title?'':'secret'}"><a href="${href(b)}">${esc(name)}</a></h3><div class="right">${right}</div>${cv(b)}</article>`;
    }).join('');
  }

  // Плашки выбора: секция с data-pick, внутри блоки с data-v.
  // data-pick-class="1:light,2:red" меняет цвет самой секции по выбору.
  const KEY = 'ts2-pick';
  const picks = (()=>{ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch(e){ return {}; } })();
  new URLSearchParams(location.search).forEach((v,k)=>{ if(k.startsWith('v-')) picks[k.slice(2)] = v; });
  const hooks = {};
  function applyPick(sec, val){
    const name = sec.dataset.pick;
    sec.querySelectorAll('[data-v]').forEach(el => { if (el.closest('[data-pick]') === sec) el.hidden = el.dataset.v !== val; });
    if (sec.dataset.pickClass){
      sec.dataset.pickClass.split(',').map(s=>s.split(':')).forEach(([v,c]) => sec.classList.toggle(c, v===val));
    }
    sec.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.val===val));
    picks[name] = val; try{ localStorage.setItem(KEY, JSON.stringify(picks)); }catch(e){}
    (hooks[name]||[]).forEach(f => f(val));
  }
  function mountPicks(){
    document.querySelectorAll('[data-pick]').forEach(sec => {
      const opts = sec.dataset.pickOptions.split(',').map(s => s.split(':'));
      const box = document.createElement('div'); box.className = 'pick';
      box.innerHTML = `<span>${sec.dataset.pickLabel}:</span>` + opts.map(([v,l]) => `<button type="button" data-val="${v}">${v===l?v:v+' '+l}</button>`).join('');
      box.addEventListener('click', e => { const b = e.target.closest('button'); if (b) applyPick(sec, b.dataset.val); });
      sec.prepend(box);
      applyPick(sec, opts.some(o => o[0]===picks[sec.dataset.pick]) ? picks[sec.dataset.pick] : opts[0][0]);
    });
  }
  const onPick = (name, f) => (hooks[name] = hooks[name] || []).push(f);

  window.SITE = { cv, films, href, mountPicks, onPick, ROMAN };
})();
