/* HistMap: רקע של מפות היסטוריות מוצמדות לקואורדינטות, מתחת למפת SVG עם סרגל שנים.
   מודול עצמאי, משותף לאתר התקווה ולאתר בורוכוב. לא נוגע בנתוני היישובים.
   שימוש:
     HistMap.init({svg, project:(lon,lat)=>[x,y], insertAfter:el, config:'/mandat/histmaps.json',
                   controls:el, credit:el, year:1937, lang:'he'});
     HistMap.setYear(y)   // לקרוא מתוך פונקציית הציור של הסרגל
   קובץ ההגדרות (JSON): {fade:1, layers:[{id, from, to, src, bounds:[lonMin,latMin,lonMax,latMax],
                         title, year, library, call, url, note}]} */
(function(){
  const NS='http://www.w3.org/2000/svg';
  const S={on:true,alpha:0.75,year:null,layers:[],fade:1,els:[]};
  const LS='histmap:';
  try{const o=localStorage.getItem(LS+'on');if(o!==null)S.on=o==='1';const a=localStorage.getItem(LS+'alpha');if(a!==null)S.alpha=+a}catch(e){}
  function weight(L,y){ // משקל השכבה בשנה y, עם מעבר הדרגתי סביב גבולות התקופה
    const f=S.fade;
    const up=Math.min(1,Math.max(0,(y-(L.from-f/2))/f+0.5));
    const dn=Math.min(1,Math.max(0,((L.to+f/2)-y)/f+0.5));
    return Math.min(up,dn);
  }
  function css(){
    if(document.getElementById('hm-css'))return;
    const s=document.createElement('style');s.id='hm-css';
    s.textContent=`.hm-img{transition:opacity .7s ease;pointer-events:none}
.hm-ctrl{display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:13px;padding:6px 4px 0}
.hm-ctrl label{display:inline-flex;align-items:center;gap:6px;cursor:pointer}
.hm-ctrl input[type=range]{width:120px;flex:0 1 120px}
.hm-credit{font-size:12px;line-height:1.45;color:var(--quiet,#5d6470);padding:4px 4px 0;min-height:2.9em}
.hm-credit a{color:inherit}
@media (max-width:860px){.hm-ctrl{font-size:14px}.hm-ctrl input[type=range]{flex:1 1 140px;width:auto}}`;
    document.head.appendChild(s);
  }
  function render(){
    const y=S.year;let best=null,bw=0;
    S.els.forEach(({L,img})=>{const w=S.on&&y!=null?weight(L,y):0;img.style.opacity=(w*S.alpha).toFixed(3);img.style.display=w>0?'':'none';
      const ww=weight(L,y);if(ww>bw){bw=ww;best=L}});
    if(S.credit){
      if(!S.on||!best){S.credit.innerHTML=S.on?'':S.t('off');return}
      const B=best,L=S.en?new Proxy(B,{get:(o,k)=>o[k+'_en']!=null?o[k+'_en']:o[k]}):B;
      S.credit.innerHTML=`${S.t('bg')}: <b>${L.title}</b>, ${L.year}. ${L.library}${L.call?', '+L.call:''}. `+
        (L.url?`<a href="${L.url}" target="_blank" rel="noopener">${S.t('scan')}</a>`:'')+(L.note?` · ${L.note}`:'');
    }
  }
  const TX={he:{bg:'רקע',scan:'הסריקה בספרייה',off:'הרקע ההיסטורי כבוי.',show:'מפה היסטורית ברקע',op:'שקיפות'},
            en:{bg:'Background',scan:'Scan at the library',off:'Historical background is off.',show:'Historical map background',op:'Opacity'}};
  async function init(o){
    css();
    S.t=k=>(TX[o.lang]||TX.he)[k];S.en=o.lang==='en';
    const cfg=typeof o.config==='string'?await fetch(o.config).then(r=>r.json()):o.config;
    S.fade=cfg.fade??1;S.layers=cfg.layers;S.credit=o.credit;S.year=o.year??null;
    if(cfg.alpha!=null&&localStorage.getItem(LS+'alpha')===null)S.alpha=cfg.alpha;
    const base=new URL(typeof o.config==='string'?o.config:location.href,location.href);
    let after=o.insertAfter;
    S.els=S.layers.map(L=>{
      const [lo0,la0,lo1,la1]=L.bounds,[x0,y0]=o.project(lo0,la1),[x1,y1]=o.project(lo1,la0);
      const img=document.createElementNS(NS,'image');
      img.setAttribute('href',new URL(L.src,base).href);
      img.setAttribute('x',x0);img.setAttribute('y',y0);img.setAttribute('width',x1-x0);img.setAttribute('height',y1-y0);
      img.setAttribute('preserveAspectRatio','none');img.setAttribute('class','hm-img');img.style.opacity=0;img.style.display='none';
      img.setAttribute('aria-hidden','true');
      after.after(img);after=img;return {L,img};
    });
    if(o.controls){
      const d=document.createElement('div');d.className='hm-ctrl';
      d.innerHTML=`<label><input type="checkbox" ${S.on?'checked':''}> ${S.t('show')}</label><label>${S.t('op')} <input type="range" min="0.15" max="1" step="0.05" value="${S.alpha}" aria-label="${S.t('op')}"></label>`;
      const [cb,rg]=d.querySelectorAll('input');
      cb.onchange=()=>{S.on=cb.checked;rg.disabled=!S.on;try{localStorage.setItem(LS+'on',S.on?'1':'0')}catch(e){}render()};
      rg.oninput=()=>{S.alpha=+rg.value;try{localStorage.setItem(LS+'alpha',S.alpha)}catch(e){}render()};
      rg.disabled=!S.on;o.controls.appendChild(d);
    }
    render();
  }
  window.HistMap={init,setYear:y=>{S.year=y;if(S.els.length)render()}};
})();
