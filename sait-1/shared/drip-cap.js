/* Буквица с подтёками крови.
   Буква рисуется на холсте, по всем нижним краям штрихов (не только по ножкам)
   ищутся места, откуда может стечь капля, и туда ставятся короткие капли
   в форме слезы: у основания натёк, потом тонкая шейка и круглая капля.
   Возвращает SVG (буква + капли одним цветом, без глянца).
   Для готового сайта выбранный вариант сохраним как статичный SVG. */
(function(){
  function rnd(seed){ let s=seed%2147483647; if(s<=0) s+=2147483646; return ()=>{ s=(s*16807)%2147483647; return (s-1)/2147483646; }; }

  window.dripCap = function(letter, font, weight, opt){
    opt = Object.assign({slope:12, seed:1, count:11, gap:.085, min:.035, max:.13, long:1, longMax:.2, width:1}, opt||{});
    const S=320, W=480, H=640, X=50, BASE=420;
    const c=document.createElement("canvas"); c.width=W; c.height=H;
    const g=c.getContext("2d"); g.fillStyle="#000"; g.font=`${weight} ${S}px "${font}"`; g.textBaseline="alphabetic";
    g.fillText(letter, X, BASE);
    const d=g.getImageData(0,0,W,H).data;
    const ink=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&d[(y*W+x)*4+3]>120;

    let x0=W,x1=0,y0=H,y1=0;
    for(let y=0;y<H;y++) for(let x=0;x<W;x++) if(ink(x,y)){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
    const gh=y1-y0, r=rnd(opt.seed);

    // нижние края штрихов: внутри буквы, а под ним пусто
    const edgeNear=(x,y)=>{ for(let dy=-7;dy<=7;dy++) if(ink(x,y+dy)&&!ink(x,y+dy+1)) return y+dy; return null; };
    const cands=[];
    for(let x=x0+2;x<=x1-2;x++){
      for(let y=y0+4;y<=y1;y++){
        if(!ink(x,y)||ink(x,y+1)) continue;
        let t=0; while(t<80&&ink(x,y-t)) t++;
        if(t<4) continue;                                     // волосяные линии не текут
        const l=edgeNear(x-5,y), rr=edgeNear(x+5,y);
        if(l===null||rr===null||Math.abs(l-rr)>opt.slope) continue;  // слишком крутой склон
        cands.push({x,y,t});
      }
    }
    // перемешать и разложить с промежутками
    for(let i=cands.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [cands[i],cands[j]]=[cands[j],cands[i]]; }
    const picked=[], minGap=gh*opt.gap;
    for(const p of cands){
      if(picked.length>=opt.count) break;
      if(picked.every(q=>Math.hypot(q.x-p.x,(q.y-p.y)*0.6)>minGap)) picked.push(p);
    }

    const drips=picked.map((p,i)=>{
      const isLong=i<opt.long;
      let len=gh*(isLong ? opt.max+(opt.longMax-opt.max)*r() : opt.min+(opt.max-opt.min)*Math.pow(r(),1.6));
      const w=Math.max(gh*.026, Math.min(p.t*.5, gh*.045))*(0.8+r()*0.4)*opt.width;
      len=Math.min(len, Math.max(gh*.05, p.t*2.4));   // с тонкого места длинная капля не течёт
      const rb=w*.44;
      // капля не должна упасть на другой штрих буквы
      for(let yy=p.y+2; yy<p.y+len+rb*2+6; yy++){ if(ink(Math.round(p.x),yy)||ink(Math.round(p.x-w/2),yy)||ink(Math.round(p.x+w/2),yy)){ len=yy-p.y-rb*2-6; break; } }
      return {x:p.x,y:p.y,w,rb,len};
    }).filter(p=>p.len>p.rb*1.6);

    // капля: широкий натёк у основания, плавное сужение, вытянутая капля внизу
    const tear=({x,y,w,rb,len})=>{
      const a=w/2, n=a*.56, ry=rb*1.35, end=y+len, cy=end-ry*.35;
      return `M${x-a*2.6},${y-2} C${x-a*1.3},${y-1} ${x-a},${y+len*.08} ${x-a},${y+len*.22}`+
             ` C${x-a},${y+len*.45} ${x-n},${cy-ry*1.2} ${x-n},${cy}`+
             ` A${rb},${ry} 0 1 0 ${x+n},${cy}`+
             ` C${x+n},${cy-ry*1.2} ${x+a},${y+len*.45} ${x+a},${y+len*.22}`+
             ` C${x+a},${y+len*.08} ${x+a*1.3},${y-1} ${x+a*2.6},${y-2} Z`;
    };

    const bottom=Math.max(y1, ...drips.map(p=>p.y+p.len+p.rb*1.4));
    const vx=x0-6, vy=y0-6, vw=x1-x0+12, vh=bottom-y0+12;
    return {
      svg:`<svg class="dc" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" data-ratio="${(vh/gh).toFixed(3)}" role="img" aria-label="${letter}">`+
          `<text x="${X}" y="${BASE}" font-family="${font}" font-weight="${weight}" font-size="${S}" fill="currentColor">${letter}</text>`+
          `<path fill="currentColor" d="${drips.map(tear).join(" ")}"/></svg>`,
      ratio: vh/gh, drips: drips.length
    };
  };
})();
