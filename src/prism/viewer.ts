type Drawing={level:string;name:string;nets:string;parents:string[];children:string[];circuit:string;overview:string;details:string[]};
const root=document.getElementById('drawing');
if(root) start(root);
function start(root:HTMLElement) {
  const modules:Drawing[]=JSON.parse(root.dataset.modules!);
  const systems:{name:string;members:string[]}[]=JSON.parse(root.dataset.systems!);
  const zh=document.documentElement.lang.startsWith('zh');
  const el=(id:string)=>document.getElementById(id)!;
  const select=(id:string)=>el(id) as HTMLSelectElement;
  const button=(id:string)=>el(id) as HTMLButtonElement;
  const view=select('perspective'),level=select('level'),system=select('system'),list=select('module'),sheet=select('sheet');
  const search=el('find-net') as HTMLInputElement;
  const host=el('drawing-host'),shadow=host.attachShadow({mode:'open'}),box=el('viewport'),bench=el('workbench');
  const paths=(m:Drawing)=>[m.circuit,m.overview,...m.details].filter(Boolean);
  const lookup=new Map(modules.flatMap(m=>paths(m).map(p=>[p,m] as const)));
  const byName=(n:string)=>modules.find(m=>m.name===n)!;
  const preferred=(m:Drawing)=>view.value==='flow'?(m.overview||m.details[0]!):m.circuit;
  const address=(path:string)=>'?sheet='+encodeURIComponent(path);
  const resource=(path:string)=>new URL(root.dataset.root!+path,location.href);
  const absolute=new Map([...lookup.keys()].map(path=>[resource(path).href,path]));
  const fallback=byName('ooo_core').overview;
  const label=(m:Drawing,path:string)=>path===m.circuit?(zh?'电路':'Circuit'):path===m.overview?(zh?'总览':'Overview'):
    m.details.indexOf(path)===0?(zh?'详图':'Detail'):(zh?'第 ':'Sheet ')+m.details.indexOf(path);
  let zoom=1,x=0,y=0,job:AbortController|undefined,drag:{x:number;y:number;ox:number;oy:number}|undefined,moved=false;
  function transform(){
    host.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')';
    button('fit').textContent=(zh?'适应':'Fit')+' · '+Math.round(zoom*100)+'%';
  }
  function scale(factor:number){
    const next=Math.max(.25,Math.min(64,zoom*factor)); x*=next/zoom;y*=next/zoom;zoom=next;transform();
  }
  function fit(){x=y=0;zoom=1;transform()}
  button('plus').onclick=()=>scale(1.5);button('minus').onclick=()=>scale(1/1.5);button('fit').onclick=fit;
  button('full').onclick=async()=>{
    if(document.fullscreenElement) await document.exitFullscreen();
    else if(bench.classList.contains('expanded')||!bench.requestFullscreen) bench.classList.toggle('expanded');
    else try{await bench.requestFullscreen()}catch{bench.classList.add('expanded')}
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape')bench.classList.remove('expanded')});
  box.onkeydown=e=>{
    switch(e.key){
      case 'ArrowLeft': x+=50;break; case 'ArrowRight': x-=50;break;
      case 'ArrowUp': y+=50;break;case 'ArrowDown': y-=50;break;
      case '+': case '=': scale(1.5);break;case '-':scale(1/1.5);break;case '0':fit();break;
      default:return;
    }
    e.preventDefault();transform();
  };
  box.onpointerdown=e=>{moved=false;drag={x:e.clientX,y:e.clientY,ox:x,oy:y}};
  box.onpointermove=e=>{
    if(!drag||!e.buttons)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(Math.hypot(dx,dy)>4){moved=true;box.setPointerCapture(e.pointerId);x=drag.ox+dx;y=drag.oy+dy;transform()}
  };
  box.onpointercancel=box.onpointerup=()=>{drag=undefined};
  function jump(path:string,save=true){
    level.value=system.value=search.value='';
    list.replaceChildren(...modules.map(m=>new Option(m.name,m.name)));
    show(lookup.has(path)?path:fallback,save);
  }
  function wire(a:Element,path:string){
    a.setAttribute('href',address(path));
    a.addEventListener('click',e=>{
      const mouse=e as MouseEvent;
      if(mouse.metaKey||mouse.ctrlKey||mouse.shiftKey)return;
      e.preventDefault();if(!moved||!shadow.contains(a)||!mouse.detail)jump(path);
    });
  }
  async function show(path:string,save=true){
    const m=lookup.get(path)!;
    if(save&&location.search!==address(path))history.pushState(null,'',address(path));
    list.value=m.name; view.value=path===m.circuit?'circuit':'flow';
    syncTabs();
    const pages=view.value==='flow'?paths(m).slice(1):[path];
    sheet.replaceChildren(...pages.map(p=>new Option(label(m,p),p)));sheet.value=path;
    button('prev').disabled=sheet.selectedIndex<=0;button('next').disabled=sheet.selectedIndex>=pages.length-1;
    el('trail').textContent=m.level+' / '+m.name+' / '+label(m,path);
    el('reference').setAttribute('href',root.dataset.book+m.name+'/');
    el('original').setAttribute('href',resource(path).href);
    for(const [id,names] of [['up',m.parents],['down',m.children]] as const) {
      el(id).replaceChildren(...names.map(n=>{const a=document.createElement('a');wire(a,preferred(byName(n)));a.textContent=n;return a}));
      if(!names.length)el(id).textContent='—';
    }
    job?.abort();job=new AbortController();const {signal}=job;
    fit();shadow.replaceChildren();el('load').textContent=zh?'载入中…':'Loading…';
    try{
      const res=await fetch(resource(path),{signal});
      if(!res.ok)throw Error();
      const xml=await res.text();if(signal.aborted)return;
      // Only indexed, prevalidated same-origin drawings are eligible.
      const svg=new DOMParser().parseFromString(xml,'image/svg+xml').documentElement;
      if(svg.localName!=='svg'||svg.querySelector('script,foreignObject'))throw Error();
      svg.setAttribute('width','100%');svg.setAttribute('height','100%');
      svg.querySelectorAll('a').forEach(a=>{
        const next=absolute.get(new URL(a.getAttribute('href')||'',resource(path)).href);
        if(next)wire(a,next);
      });
      shadow.append(svg);el('load').textContent='';
    }catch{if(!signal.aborted)el('load').textContent=zh?'无法加载，请尝试原图。':'Drawing unavailable. Try Original SVG.'}
  }
  function filter(){
    const term=search.value.toLowerCase().trim(), members=systems.find(s=>s.name===system.value)?.members;
    const matches=modules.filter(m=>(!level.value||m.level===level.value)&&(!members||members.includes(m.name))&&(m.name+' '+m.nets+' '+paths(m).join(' ')).toLowerCase().includes(term));
    const choice=matches.find(m=>m.name===list.value)||matches[0];
    list.replaceChildren(...matches.map(m=>new Option(m.name,m.name)));
    if(choice)show(preferred(choice));
    else{job?.abort();el('load').textContent=zh?'无匹配，保留上一张图':'No matches. Last drawing retained.'}
  }
  level.onchange=system.onchange=search.oninput=filter;
  view.onchange=list.onchange=()=>{if(list.value)show(preferred(byName(list.value)))};
  sheet.onchange=()=>show(sheet.value);
  button('prev').onclick=()=>show(sheet.options[sheet.selectedIndex-1]!.value);
  button('next').onclick=()=>show(sheet.options[sheet.selectedIndex+1]!.value);
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-view]')){
    b.onclick=()=>{view.value=b.dataset.view!;if(list.value)show(preferred(byName(list.value)));syncTabs()};
  }
  for(const b of root.querySelectorAll<HTMLButtonElement>('[data-lv]')){
    b.onclick=()=>{level.value=b.dataset.lv!;filter();syncTabs()};
  }
  function syncTabs(){
    root.querySelectorAll<HTMLElement>('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view.value)));
    root.querySelectorAll<HTMLElement>('[data-lv]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lv===level.value)));
  }
  const restore=()=>jump(new URLSearchParams(location.search).get('sheet')||fallback,false);
  window.addEventListener('popstate',restore);restore();
}
