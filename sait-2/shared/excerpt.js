// «Первые страницы» первой книги: разворот с листанием (2.1) и страница с голосом автора (2.4).
// Перенесено из одобренного сайта 1. Нужны: SHOP, dripCap, READING и разметка с id spread/pl/pr/prev/next/pg, vpage/voice/play/...
(function(){
  const P=[
    "не знаю, чего я хочу. Но я знаю абсолютно точно, чего я не хочу: я не хочу, чтобы мне указывали, чего мне хотеть.",
    "В отличие от миллионов людей, убаюканных спасительной амнезией раннего детства, я помню свою жизнь с первого мгновения. Этот холодный, ослепляющий свет больничной лампы, чужие, пахнущие спиртом руки и мой первый крик. Он не был плачем беспомощности. Это был яростный, чистокровный протест против того, что меня вытолкнули в этот мир без моего согласия. Меня не спросили. И это стало началом моей войны со Вселенной.",
    "Сегодня мне уже за пятьдесят. За спиной полвека чужих, навязанных правил, которые я ломал с хрустом, и глубокие шрамы, которые оставляла на мне жизнь, когда ломала меня. И сейчас, запершись в этой комнате, я решился поделиться с вами своими размышлениями.",
    "Перед вами не мемуары умудрённого опытом старика, жаждущего сострадания или аплодисментов. Это честная карта моих катастроф. В ней я делюсь точными наблюдениями о том, как меня формировала жёсткая среда и как мой выбор идти против всех помогал мне взлетать, а чаще безжалостно сбивал с ног на пыльную обочину.",
    "Если вы держите в руках эту книгу, знайте: вы добровольно ступили на опасную территорию. На этих страницах нет спасительных иллюзий. Но вы получите огромный, тяжёлый, золотой кусок настоящего живого опыта. Он выплавлен в огне моих личных кризисов и поражений.",
    "Если, конечно, у вас хватит смелости дочитать книгу до конца."
  ];

  window.mountExcerpt = function(book){
    const S=SHOP, out=S.canBuy(book);
    let CAP='';
    const para=(t,withCap)=>`<p>${withCap?CAP:''}${t}</p>`;
    const endAct = out ? `<a class="btn" href="#formats">Выбрать формат</a>` : `<a class="btn" href="#letter">Узнать о выходе</a>`;
    const PAGES=()=>[
      {run:'Театр социопата',num:7,html:`<p class="chapter">Предисловие</p><p class="ch-title">Чего стоит быть собой</p><p class="ch-sub">I. Взгляд без розовых очков</p><div style="height:26px"></div>${para(P[0],true)}${para(P[1])}`},
      {run:'Предисловие',num:8,html:para(P[2])+para(P[3])},
      {run:'Театр социопата',num:9,html:para(P[4])+para(P[5])},
      {run:'Предисловие',num:10,html:`<div class="end">
          <p class="chapter">Конец отрывка</p>
          <p class="ch-title">Дальше в книге</p>
          <ul><li>II. Свет в тёмном переулке</li><li>III. Моя личная война с системой</li><li>Мораль, от которой нельзя сбежать</li></ul>
          <div class="line"></div>
          <p class="info"><b>${S.esc(book.statusText)}</b>Бумажная книга, следом аудиокнига. ${out?'':'Узнайте первым, когда книга выйдет.'}</p>
          ${endAct}
        </div>`}
    ];
    let pages=[], cur=0, busy=false;
    const pl=document.getElementById('pl'), pr=document.getElementById('pr'), spread=document.getElementById('spread');
    const fill=(el,p,side)=>{ el.innerHTML=`<div class="run">${p.run}</div><div class="bk">${p.html}</div><div class="num">${p.num}</div>`; el.className='page '+side; };
    const pageEl=(p,side)=>{ const d=document.createElement('div'); fill(d,p,side); return d; };
    function render(){ fill(pl,pages[cur*2],'l'); fill(pr,pages[cur*2+1],'r'); document.getElementById('pg').textContent=`${cur+1} / 2`; document.getElementById('prev').disabled=cur===0; document.getElementById('next').disabled=cur===1; }
    // все страницы одной высоты: меряем самую высокую при текущей ширине
    function fitPages(){
      if(!pages.length||!spread.offsetWidth) return;
      const w=pl.getBoundingClientRect().width||spread.offsetWidth/2;
      const probe=document.createElement('div'); probe.style.cssText=`position:absolute;visibility:hidden;left:-9999px;top:0;width:${w}px`; spread.appendChild(probe);
      let max=0; pages.forEach((p,i)=>{ const el=pageEl(p,i%2?'r':'l'); el.style.height='auto'; probe.appendChild(el); max=Math.max(max,el.offsetHeight); });
      probe.remove();
      spread.style.setProperty('--ph',Math.ceil(max)+'px');
    }
    function flip(dir){
      if(busy) return; const to=cur+dir; if(to<0||to>1) return;
      const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, narrow=matchMedia('(max-width:980px)').matches;
      if(reduce||narrow){ cur=to; render(); if(narrow) spread.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); return; }
      busy=true;
      const leaf=document.createElement('div'); leaf.className='leaf '+(dir>0?'fwd':'back');
      const front=dir>0?pages[cur*2+1]:pages[cur*2], backP=dir>0?pages[to*2]:pages[to*2+1];
      const fa=document.createElement('div'); fa.className='face a'; fa.appendChild(pageEl(front,dir>0?'r':'l'));
      const fb=document.createElement('div'); fb.className='face b'; fb.appendChild(pageEl(backP,dir>0?'l':'r'));
      leaf.append(fa,fb); spread.appendChild(leaf);
      if(dir>0) fill(pr,pages[to*2+1],'r'); else fill(pl,pages[to*2],'l');
      void leaf.offsetWidth;            // браузер запоминает начальное положение листа
      leaf.classList.add('go');
      let done=false;
      const finish=()=>{ if(done) return; done=true; cur=to; render(); leaf.remove(); busy=false; };
      leaf.addEventListener('transitionend',e=>{ if(e.target===leaf) finish(); });
      setTimeout(finish,1400);   // запасной выход, если анимация не дошла до конца
    }
    document.getElementById('next').onclick=()=>flip(1);
    document.getElementById('prev').onclick=()=>flip(-1);

    // 2.4: подсветка слова по времени записи, клик по слову = перемотка
    function buildVoice(VCAP){
      const box=document.getElementById('vpage'); let firstP=true;
      box.innerHTML=READING.map(b=>{
        const words=b.w.map(([w,s],i)=>{
          if(b.k==='p'&&firstP&&i===0){ firstP=false; return `<span class="w" data-t="${s}">${VCAP}</span>`; }
          return `<span class="w" data-t="${s}">${w}</span>`;
        }).join(' ');
        return `<p${b.k==='h'?' class="hd"':''}>${words}</p>`;
      }).join('');
      const W=[...box.querySelectorAll('.w')], T=W.map(w=>+w.dataset.t);
      const audio=document.getElementById('voice'), play=document.getElementById('play'), ico=document.getElementById('ico'), bar=document.getElementById('bar'), seek=document.getElementById('seek');
      const fmt=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
      let cw=-1;
      const paint=()=>{
        const t=audio.currentTime, d=audio.duration||62.5;
        bar.style.width=(t/d*100)+'%'; seek.setAttribute('aria-valuenow',Math.round(t/d*100));
        document.getElementById('tNow').textContent=fmt(t);
        let i=-1; for(let k=0;k<T.length;k++){ if(T[k]<=t+0.05) i=k; else break; }
        if(i!==cw){ cw=i; W.forEach((w,k)=>{ w.classList.toggle('on',k<i); w.classList.toggle('now',k===i); }); }
      };
      const icon=p=>ico.innerHTML=p?'<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>':'<path d="M7 4.5v15l13-7.5z"/>';
      play.onclick=()=>{ if(audio.paused){ audio.play(); } else audio.pause(); };
      audio.addEventListener('play',()=>{ icon(true); box.classList.add('playing'); play.setAttribute('aria-label','Пауза'); });
      audio.addEventListener('pause',()=>{ icon(false); play.setAttribute('aria-label','Слушать'); });
      audio.addEventListener('timeupdate',paint);
      audio.addEventListener('loadedmetadata',()=>document.getElementById('tAll').textContent=fmt(audio.duration));
      audio.addEventListener('ended',()=>{ setTimeout(()=>{ audio.currentTime=0; box.classList.remove('playing'); W.forEach(w=>w.className='w'); cw=-1; paint(); },1200); });
      box.addEventListener('click',e=>{ const w=e.target.closest('.w'); if(!w) return; audio.currentTime=Math.max(0,+w.dataset.t-0.05); box.classList.add('playing'); if(audio.paused) audio.play(); else paint(); });
      const seekTo=x=>{ const r=seek.getBoundingClientRect(); audio.currentTime=Math.min(1,Math.max(0,(x-r.left)/r.width))*(audio.duration||62.5); box.classList.add('playing'); paint(); };
      seek.addEventListener('click',e=>seekTo(e.clientX));
      seek.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'){audio.currentTime+=5;paint()} if(e.key==='ArrowLeft'){audio.currentTime=Math.max(0,audio.currentTime-5);paint()} });
    }

    // буквица рисуется по шрифту, поэтому ждём шрифты
    return Promise.all([
      document.fonts.load('800 100px "Playfair Display"','Я'),
      document.fonts.load('600 18px "Playfair Display"','Я'),
      document.fonts.load('400 18px "PT Serif"','я')
    ]).catch(()=>{}).then(()=>{
      const c=dripCap("Я","Playfair Display",800,{seed:9,count:16,gap:.045,slope:18,max:.1,long:2,longMax:.17});
      CAP=c.svg.replace('class="dc"',`class="dc" style="height:${(c.ratio*5.1).toFixed(2)}em"`);
      pages=PAGES(); render(); fitPages(); buildVoice(CAP);
      let rt; addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(fitPages,150); });
      return fitPages;
    });
  };
})();
