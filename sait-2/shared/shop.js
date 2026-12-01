// Сайт 2: своя копия (добавлен выбор формата сразу: data-f у кнопки).
// Общая логика всех макетов: какие книги показывать, окно покупки, формы заявок
// и переключатель «Сейчас / Когда выйдут три книги» (он нужен только в макете).
(function () {
  const KEY = "ts2-demo"; // у сайта 2 своё состояние, чтобы на одном адресе с сайтом 1 они не переключали друг друга
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // Ссылка с ?demo=future или ?demo=now сразу включает нужное состояние (удобно отправить клиенту).
  const dq = new URLSearchParams(location.search).get("demo");
  if (dq === "future" || dq === "now") { try { localStorage.setItem(KEY, dq); } catch (e) {} }

  const S = {
    esc,
    state() { return localStorage.getItem(KEY) === "future" ? "future" : "now"; },
    books() { return window.SITE_BOOKS[S.state()]; },
    book(id) { return S.books().find(b => String(b.id) === String(id)) || S.books()[0]; },
    released() { return S.books().filter(b => b.status === "out"); },
    upcoming() { return S.books().filter(b => b.status !== "out"); },
    param(name) { return new URLSearchParams(location.search).get(name); },
    price(n) { return n == null ? "" : n.toLocaleString("ru-RU") + " ₽"; },
    from(b) {
      const p = (b.formats || []).map(f => f.price).filter(x => x != null);
      return p.length ? "от " + S.price(Math.min.apply(null, p)) : "";
    },
    canBuy(b) { return b.status === "out" || b.status === "preorder"; },
    name(b) { return b.title || b.act; },

    // Обложка: настоящая картинка или типографская заглушка в цветах страницы.
    cover(b, base, cls) {
      cls = cls || "";
      if (b.cover) return `<div class="cover ${cls}" role="img" aria-label="Обложка книги «${esc(S.name(b))}»" style="background-image:url('${base}${b.cover}')"></div>`;
      if (b.status === "writing") return `<div class="cover closed ${cls}" role="img" aria-label="${esc(b.act)}: занавес закрыт"><span class="c-act">${esc(b.act)}</span><span class="c-closed">Занавес закрыт</span></div>`;
      return `<div class="cover gen ${cls}" role="img" aria-label="Обложка-заглушка: ${esc(S.name(b))}"><span class="c-author">Алексей Швалев</span><span class="c-title">${esc(S.name(b))}</span><span class="c-genre">${esc(b.genre)}</span></div>`;
    },

    // Переключатель для показа клиенту. На готовом сайте его не будет.
    mountSwitch() {
      const st = S.state();
      const bar = document.createElement("div");
      bar.className = "demo-switch";
      bar.innerHTML = `<span>Макет:</span>
        <button type="button" data-s="now" aria-pressed="${st === "now"}">Сейчас</button>
        <button type="button" data-s="future" aria-pressed="${st === "future"}">Когда выйдут три книги</button>`;
      bar.addEventListener("click", e => {
        const b = e.target.closest("button"); if (!b) return;
        localStorage.setItem(KEY, b.dataset.s);
        const u = new URL(location.href); u.searchParams.set("demo", b.dataset.s); location.href = u.toString();
      });
      document.body.appendChild(bar);
    },

    // Окно покупки. Шаг 1: форматы и магазины. Шаг 2: заявка на покупку на сайте
    // (на готовом сайте на этом шаге откроется оплата картой через ЮKassa).
    buy(id, fi) {
      const b = S.book(id);
      let d = document.getElementById("buy-dialog");
      if (!d) {
        d = document.createElement("dialog");
        d.id = "buy-dialog"; d.className = "buy";
        d.addEventListener("click", e => { if (e.target === d) d.close(); });
        document.body.appendChild(d);
      }
      const rows = (b.formats || []).map((f, i) => `
        <div class="buy-row">
          <div class="buy-kind"><b>${esc(f.kind)}</b><span>${esc(f.note || "")}</span></div>
          <div class="buy-price">${f.price != null ? S.price(f.price) : "Скоро"}</div>
          <div class="buy-acts">
            ${f.ozon ? `<a class="buy-store" href="${esc(f.ozon)}" target="_blank" rel="noopener">Ozon</a>` : ""}
            ${f.wb ? `<a class="buy-store" href="${esc(f.wb)}" target="_blank" rel="noopener">Wildberries</a>` : ""}
            ${f.site && f.price != null ? `<button class="buy-main" type="button" data-f="${i}">${b.status === "preorder" ? "Предзаказ" : "Купить здесь"}</button>` : ""}
          </div>
        </div>`).join("");
      const soon = !S.canBuy(b);
      d.innerHTML = `
        <button class="buy-x" type="button" aria-label="Закрыть">×</button>
        <div class="buy-step">
          <h3>${esc(S.name(b))}</h3>
          <p class="buy-lead">${esc(b.act)}. ${esc(b.statusText)}.</p>
          ${rows || ""}
          ${soon ? `<p class="buy-note">${b.status === "writing" ? "Книга ещё пишется." : "Книга пока не продаётся. Ссылки на Ozon и Wildberries появятся в день выхода."} Оставьте контакт, и автор напишет, когда можно будет купить.</p>
          <form class="buy-form" data-notify><input type="text" required placeholder="Телефон или Telegram" aria-label="Телефон или Telegram"><button class="buy-main" type="submit">Сообщить мне</button></form>` : ""}
        </div>`;
      d.querySelector(".buy-x").onclick = () => d.close();
      d.querySelectorAll("button[data-f]").forEach(btn => btn.onclick = () => {
        const f = b.formats[+btn.dataset.f];
        d.querySelector(".buy-step").innerHTML = `
          <h3>${esc(f.kind)}: ${S.price(f.price)}</h3>
          <p class="buy-lead">«${esc(S.name(b))}». Оставьте контакт, чтобы оформить ${b.status === "preorder" ? "предзаказ" : "покупку"}.</p>
          <form class="buy-form col" data-done="На готовом сайте здесь откроется оплата картой, а книга или ссылка на аудио придёт после оплаты. Сейчас это макет, заявка никуда не отправлена.">
            <input type="text" required placeholder="Имя" aria-label="Имя">
            <input type="text" required placeholder="Телефон или Telegram" aria-label="Телефон или Telegram">
            <button class="buy-main" type="submit">Перейти к оплате</button>
          </form>`;
        S.forms(d);
      });
      S.forms(d);
      d.showModal();
      // Кнопка у конкретного формата сразу открывает заявку на этот формат.
      if (fi != null && fi !== "") { const fb = d.querySelector(`button[data-f="${fi}"]`); if (fb) fb.click(); }
    },

    // Формы «Сообщить о выходе» и заявки: в макете просто показывают ответ.
    forms(root) {
      (root || document).querySelectorAll("form[data-notify], form[data-done]").forEach(f => {
        if (f._ok) return; f._ok = true;
        f.addEventListener("submit", e => {
          e.preventDefault();
          const msg = f.dataset.done || "Спасибо. Напишем, как только книга выйдет.";
          const p = document.createElement("p"); p.className = "form-done"; p.textContent = msg;
          f.replaceWith(p);
        });
      });
    },

    bindBuy(root) {
      (root || document).querySelectorAll("[data-buy]").forEach(el => el.addEventListener("click", e => { e.preventDefault(); S.buy(el.dataset.buy, el.dataset.f); }));
    },

    // Появление блоков при прокрутке. Без скрипта всё видно сразу.
    reveal() {
      document.documentElement.classList.add("js");
      const els = document.querySelectorAll(".rise");
      if (!("IntersectionObserver" in window)) { els.forEach(el => el.classList.add("in")); return; }
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
      els.forEach(el => io.observe(el));
    }
  };
  window.SHOP = S;

  // Базовые стили окна покупки и переключателя. Цвета берутся из переменных страницы.
  const css = `
  .demo-switch{position:fixed;left:16px;bottom:16px;z-index:50;display:flex;align-items:center;gap:6px;padding:6px;background:#fff;color:#111;font:500 14px/1 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)}
  .demo-switch span{padding:0 6px 0 4px;color:#666}
  .demo-switch button{font:inherit;border:0;background:#eee;color:#111;padding:9px 12px;cursor:pointer}
  .demo-switch button[aria-pressed="true"]{background:#111;color:#fff}
  dialog.buy{margin:auto;width:min(640px,calc(100% - 24px));max-height:calc(100dvh - 24px);border:0;padding:clamp(22px,4vw,40px);background:var(--dlg-bg,#fff);color:var(--dlg-ink,#111);font-family:var(--dlg-font,serif);box-shadow:0 30px 80px rgba(0,0,0,.5)}
  dialog.buy::backdrop{background:rgba(0,0,0,.72)}
  dialog.buy[open]{animation:dlg .35s cubic-bezier(.2,.7,.2,1)}
  @keyframes dlg{from{opacity:0;transform:translateY(18px)}}
  .buy-x{position:absolute;right:10px;top:8px;width:44px;height:44px;border:0;background:none;color:inherit;font-size:30px;cursor:pointer}
  .buy h3{font:400 clamp(26px,3vw,34px)/1.1 var(--dlg-head,inherit);padding-right:40px}
  .buy-lead{color:var(--dlg-muted,#666);margin:8px 0 22px}
  .buy-row{display:grid;grid-template-columns:1fr auto;gap:10px 16px;padding:16px 0;background:linear-gradient(var(--dlg-line,rgba(0,0,0,.12)),var(--dlg-line,rgba(0,0,0,.12))) top/100% 1px no-repeat}
  .buy-kind b{display:block;font-weight:500;font-size:19px}.buy-kind span{font-size:15px;color:var(--dlg-muted,#666)}
  .buy-price{font-size:21px;text-align:right;font-variant-numeric:tabular-nums}
  .buy-acts{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap}
  .buy-acts:empty{display:none}
  .buy-store,.buy-main{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 18px;font:500 16px/1 var(--dlg-font,serif);cursor:pointer;border:0;text-decoration:none;transition:transform .15s,opacity .2s}
  .buy-store{background:var(--dlg-soft,#eee);color:var(--dlg-ink,#111)}
  .buy-main{background:var(--dlg-accent,#111);color:var(--dlg-on-accent,#fff)}
  .buy-store:hover,.buy-main:hover{opacity:.85}.buy-store:active,.buy-main:active{transform:scale(.97)}
  .buy-note{color:var(--dlg-muted,#666);margin:18px 0 14px}
  .buy-form{display:flex;gap:8px;flex-wrap:wrap}.buy-form.col{flex-direction:column}
  .buy-form input{flex:1 1 220px;min-height:48px;border:0;padding:0 14px;background:var(--dlg-soft,#eee);color:var(--dlg-ink,#111);font:400 17px var(--dlg-font,serif)}
  .form-done{font-size:19px;padding:12px 0}
  .js .rise{opacity:0;transform:translateY(24px);transition:opacity .8s ease,transform .8s cubic-bezier(.2,.7,.2,1)}
  .js .rise.in{opacity:1;transform:none}
  @media (prefers-reduced-motion:reduce){.js .rise{opacity:1;transform:none;transition:none}dialog.buy[open]{animation:none}}
  @media print{.demo-switch{display:none}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
})();
