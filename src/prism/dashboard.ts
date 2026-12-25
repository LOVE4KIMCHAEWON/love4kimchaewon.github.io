type Counters=Record<string,number>&{cycles:number;instret:number};
type Dataset=Record<string,Record<string,Counters>>;
type Point={label:string;params:Record<string,number>;area_um2:number;period_ns:number;power:number|null;memory_cycles:number};
const dashboard=document.getElementById('dashboard');
if(dashboard) mount(dashboard);
function mount(root:HTMLElement){
  const points:Record<string,Point>=JSON.parse(root.dataset.points!);
  const L=(z:string,e:string)=>document.documentElement.lang.startsWith('zh')?z:e;
  const get=(id:string)=>document.getElementById(id)!;
  const select=(id:string)=>get(id) as HTMLSelectElement;
  const group=select('group'),program=select('program'),base=select('baseline'),metric=select('measure'),point=select('point');
  const filter=get('parameter') as HTMLInputElement;
  const cache=new Map<string,Dataset>();
  const geo=(xs:number[])=>Math.exp(xs.reduce((v,x)=>v+Math.log(x),0)/xs.length);
  const format=(v:number|null)=>v===null?'—':v.toLocaleString('en-US',{maximumFractionDigits:3});
  let data:Dataset={},programs:string[]=[],ticket=0;
  const options=(s:HTMLSelectElement,names:string[])=>s.replaceChildren(...names.map(n=>new Option(n,n)));
  const params=(p:Point)=>Object.entries(p.params).map(([k,v])=>k+'='+v).join(' ');
  async function fetchSet(name:string){
    if(!cache.has(name)){
      const response=await fetch(root.dataset.path+name+'.json');
      if(!response.ok)throw Error();
      cache.set(name,await response.json());
    }
    return cache.get(name)!;
  }
  async function load(initial=false){
    const seq=++ticket, name=group.value, variant=name==='dse'||name==='ablation';
    get('status').textContent=L('加载中…','Loading…');
    try{
      const rows=await fetchSet(name);
      const result=variant?{w3:(await fetchSet('cores')).w3!,...rows}:rows;
      if(seq!==ticket)return;
      data=result;
      const names=Object.keys(data);
      programs=Object.keys(data[names[0]!]!);
      options(program,programs);program.prepend(new Option(L('几何平均','Geometric mean'),''));
      program.value=name==='micro'?'micro/alu_indep':'';
      options(base,names);options(point,names);point.value=names.includes('w3')?'w3':names[0]!;
      filter.value='';metric.value=name==='micro'?'ipc':name==='p3'?'time':'speed';
      if(initial){
        const query=new URLSearchParams(location.search);
        for(const field of [base,point,metric,program]){
          const key=query.get(field.id);
          if(key!==null&&[...field.options].some(o=>o.value===key))field.value=key;
        }
        filter.value=query.get('q')||'';
      }
      render();
    }catch{if(seq===ticket)get('status').textContent=L('数据无法加载，请刷新。','Data unavailable. Reload to retry.')}
  }
  function render(){
    if(!data[base.value])return;
    const selected=program.value?[program.value]:programs;
    const q=filter.value.trim().toLowerCase();
    const names=Object.keys(data).filter(n=>n===base.value||[n,points[n]!.label,params(points[n]!)].join(' ').toLowerCase().includes(q));
    const reference=data[base.value]!,refPeriod=points[base.value]!.period_ns;
    const rows=names.map(n=>{
      const p=points[n]!, rows=data[n]!;
      const aggregate=(f:(r:Counters,key:string)=>number)=>geo(selected.map(k=>f(rows[k]!,k)));
      const time=aggregate(r=>r.cycles*p.period_ns/1000),ipc=aggregate(r=>r.instret/r.cycles);
      const speed=aggregate((r,k)=>reference[k]!.cycles*refPeriod/(r.cycles*p.period_ns));
      const values:Record<string,number|null>={speed,time,ipc,cycles:aggregate(r=>r.cycles),area:p.area_um2/1e6,clock:p.period_ns,power:p.power};
      return {n,value:values[metric.value]!,fields:[ipc,time,speed,p.period_ns,p.area_um2/1e6,p.power]};
    });
    get('metric').textContent=metric.selectedOptions[0]!.text;
    const max=Math.max(...rows.map(r=>r.value??0),.00001);
    const tbody=get('results');tbody.replaceChildren();
    for(const {n,value,fields} of rows){
      const tr=document.createElement('tr'),button=document.createElement('button');
      button.textContent=n;button.title=points[n]!.label;
      button.onclick=()=>{point.value=n;render()};
      tr.insertCell().append(button);
      const cell=tr.insertCell();cell.textContent=format(value);cell.style.setProperty('--share',(value??0)*100/max+'%');
      fields.forEach(v=>tr.insertCell().textContent=format(v));tbody.append(tr);
    }
    const n=point.value,p=points[n]!;
    get('status').textContent=names.length+' / '+Object.keys(data).length+' · '+selected.length+L(' 个程序 · 始终显示参考配置 ',' program(s) · reference always shown ')+base.value;
    get('selected').textContent=n+' · '+p.label;
    get('config').textContent=params(p)+' · '+p.memory_cycles+L(' 主存周期',' memory cycles');
    const counters=get('counters');counters.replaceChildren();
    if(program.value)for(const [key,v] of Object.entries(data[n]![program.value]!)){
      const span=document.createElement('span');span.textContent=key+' '+v;counters.append(span);
    }
    else counters.textContent=L('选择一个程序以查看计数器。','Choose one program to inspect its counters.');
    const query=new URLSearchParams();
    for(const field of [group,program,metric,base,point])query.set(field.id,field.value);
    if(q)query.set('q',q);
    history.replaceState(null,'','?'+query);
  }
  const start=new URLSearchParams(location.search).get('group');
  if(start&&[...group.options].some(o=>o.value===start))group.value=start;
  group.onchange=()=>load();
  for(const s of [base,point,program,metric,filter])s.oninput=render;
  load(true);
}
