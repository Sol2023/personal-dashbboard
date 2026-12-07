
(() => {
  'use strict';
  const C = window.DASHBOARD_CONFIG;
  const $ = id => document.getElementById(id);
  const WEEK = ['周日','周一','周二','周三','周四','周五','周六'];
  const pad = n => String(n).padStart(2,'0');
  const tz = C.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timeFormat = new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const nowParts = () => {
    const p = Object.fromEntries(timeFormat.formatToParts(new Date()).map(x=>[x.type,x.value]));
    return {key:`${p.year}-${p.month}-${p.day}`,h:+p.hour,m:+p.minute,s:+p.second,minutes:+p.hour*60+(+p.minute)+(+p.second)/60};
  };
  const dateObj = key => new Date(key+'T12:00:00Z');
  const dayOf = key => dateObj(key).getUTCDay();
  const addDays = (key,n) => { const d=dateObj(key);d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10); };
  const dateLabel = key => `${key.slice(0,4)}年${+key.slice(5,7)}月${+key.slice(8,10)}日 · ${WEEK[dayOf(key)]}`;
  const mins = s => {const [h,m]=s.split(':').map(Number);return h*60+m;};
  const make = (tag, cls, val) => {const el=document.createElement(tag);if(cls)el.className=cls;if(val!==undefined)el.textContent=val;return el;};
  const category = e => C.categories[e.category] || {label:e.category,color:'#a3aec2'};
  const eventsFor = key => (C.overrides?.[key] ?? C.schedule[dayOf(key)] ?? []).map(e=>({...e,a:mins(e.start),b:mins(e.end)})).filter(e=>Number.isFinite(e.a)&&Number.isFinite(e.b)&&e.a>=0&&e.b<=1440&&e.b>e.a).sort((a,b)=>a.a-b.a);
  let persisted=true;
  const keyPrefix='personal-dashboard:v1:';
  const memory={};
  function load(key, fallback) {
    try { const raw=localStorage.getItem(keyPrefix+key);return raw===null?fallback:JSON.parse(raw); }
    catch {persisted=false;return memory[key]??fallback;}
  }
  function save(key,val) {
    memory[key]=val;
    try {localStorage.setItem(keyPrefix+key,JSON.stringify(val));}
    catch {persisted=false;}
    $('storage-status').textContent=persisted?'数据保存在本机浏览器 · 无需登录':'浏览器存储不可用 · 当前会话临时保存';
  }
  let actual=nowParts().key, selected=actual, events=[], eventRows=[], followToday=true;
  let habitsForDay=[], habitState={}, priorities=[];
  const applyTheme = theme => {document.documentElement.dataset.theme=theme==='light'?'light':'dark';$('theme').textContent=theme==='light'?'☾':'☀';document.querySelector('meta[name="theme-color"]').content=theme==='light'?'#edf1f7':'#0c111b';};
  applyTheme(load('theme',C.theme));
  $('theme').addEventListener('click',()=>{const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';applyTheme(theme);save('theme',theme);});
  const fullscreen=$('fullscreen');
  const fsRequest=document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  if (!fsRequest) {fullscreen.hidden=true;fullscreen.style.display='none';}
  else fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement){const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document);}else await fsRequest.call(document.documentElement);}catch{fullscreen.title='此浏览器不允许全屏；可使用添加到主屏幕';}});
  $('zone').textContent=tz;
  $('annual-year').textContent=`${C.annual.year} ANNUAL FOCUS`;
  $('annual-title').textContent=C.annual.title;
  $('annual-subtitle').textContent=C.annual.subtitle;
  C.annual.goals.forEach(g=>$('annual-goals').append(make('span','goal',g)));
  Object.values(C.categories).forEach(c=>{const row=make('span','legend-item');const dot=make('i','dot');dot.style.setProperty('--cat',c.color);row.append(dot,make('span','',c.label));$('legend').append(row);});
  function setDate(key, follow=key===actual) {selected=key;followToday=follow;renderDate();tick();}
  $('prev').addEventListener('click',()=>setDate(addDays(selected,-1)));
  $('next').addEventListener('click',()=>setDate(addDays(selected,1)));
  $('today').addEventListener('click',()=>setDate(nowParts().key,true));
  function renderDate(){
    const monday=addDays(selected,-((dayOf(selected)+6)%7));
    $('week').replaceChildren();
    for(let i=0;i<7;i++){
      const key=addDays(monday,i),b=make('button','day'+(key===selected?' selected':'')+(key===actual?' is-today':''));
      b.type='button';b.setAttribute('aria-label',dateLabel(key));b.setAttribute('aria-pressed',String(key===selected));b.append(make('span','',WEEK[dayOf(key)]),make('strong','',String(+key.slice(8,10))));b.addEventListener('click',()=>setDate(key));$('week').append(b);
    }
    $('agenda-title').textContent=selected===actual?'今日行程':`${+selected.slice(5,7)}月${+selected.slice(8,10)}日 · ${WEEK[dayOf(selected)]}`;
    $('day-theme').textContent=C.dayThemes[dayOf(selected)]||'';
    events=eventsFor(selected);eventRows=[];$('schedule').replaceChildren();
    events.forEach(e=>{const row=make('div','event');row.style.setProperty('--cat',category(e).color);const title=make('div','event-title',e.title);if(e.detail)title.append(make('span','event-detail',e.detail));const tag=make('span','event-tag','');row.append(make('span','event-time',`${e.start}–${e.end}`),make('i','event-bar'),title,tag);$('schedule').append(row);eventRows.push({row,tag});});
    if(!events.length)$('schedule').append(make('div','empty','这一天还没有安排。'));
    habitsForDay=C.habits.filter(h=>!h.days||h.days.includes(dayOf(selected)));
    habitState=load(selected+':habits',{});$('habits').replaceChildren();
    habitsForDay.forEach(h=>{const label=make('label','habit-row'),input=make('input');input.type='checkbox';input.checked=!!habitState[h.id];input.addEventListener('change',()=>{habitState[h.id]=input.checked;save(selected+':habits',habitState);updateHabits();});label.append(input,make('span','',h.label));$('habits').append(label);});
    updateHabits();
    priorities=load(selected+':priorities',[]);$('priorities').replaceChildren();
    for(let i=0;i<3;i++){
      if(!priorities[i])priorities[i]={text:'',done:false};const p=priorities[i],row=make('div','priority-row'+(p.done?' done':'')),check=make('input'),input=make('input');check.type='checkbox';check.checked=p.done;check.setAttribute('aria-label',`完成重点 ${i+1}`);input.type='text';input.placeholder=`重点 ${i+1} · 点击输入`;input.value=p.text;input.maxLength=150;input.setAttribute('aria-label',`重点 ${i+1}`);check.addEventListener('change',()=>{p.done=check.checked;row.classList.toggle('done',p.done);save(selected+':priorities',priorities);});input.addEventListener('input',()=>{p.text=input.value;save(selected+':priorities',priorities);});row.append(check,input);$('priorities').append(row);
    }
    if(!persisted)$('storage-status').textContent='浏览器存储不可用 · 当前会话临时保存';
  }
  function updateHabits(){const n=habitsForDay.filter(h=>habitState[h.id]).length,total=habitsForDay.length;$('habit-count').textContent=`${n} / ${total}`;$('habit-progress').style.width=`${total?n/total*100:0}%`;}
  function duration(seconds){const n=Math.max(0,Math.ceil(seconds)),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return h?`${h}:${pad(m)}:${pad(s)}`:`${pad(m)}:${pad(s)}`;}
  function renderFocus(now,ci,ni){
    const container=$('focus-content');container.replaceChildren();
    const today=selected===now.key;
    const current=ci>=0?events[ci]:null,next=ni>=0?events[ni]:null;
    const main=make('div','focus-main'),left=make('div'),right=make('div');
    let focus=current||next;let label,remaining,sub;
    if(today){label=current?'NOW · 当前任务':next?'UP NEXT · 下一项':'TODAY · 今日结束';remaining=current?(current.b-now.minutes)*60:next?(next.a-now.minutes)*60:null;sub=current?'距离结束':'距离开始';}
    else {label='DAY PREVIEW · 日程预览';focus=events[0]||null;remaining=null;}
    $('focus-label').textContent=label;
    left.append(make('div','focus-name',focus?.title||'自由安排'),make('div','focus-time',focus?`${focus.start} – ${focus.end}`:today?'今天没有更多固定行程':'没有固定行程'));
    if(remaining!==null&&remaining!==undefined){right.append(make('div','countdown',duration(remaining)),make('div','countdown-label',sub));}
    main.append(left,right);container.append(main);
    const after=today?(current?next:ni>=0?events[ni+1]:null):events[1];
    const line=make('div','next-line');line.append(make('span','muted','接下来'),make('span','next-name',after?`${after.start} · ${after.title}`:today?'休息 / 明天继续':'自由安排'));container.append(line);
  }
  function tick(){
    const now=nowParts();
    if(now.key!==actual){actual=now.key;if(followToday)selected=actual;renderDate();}
    const h=now.h%12||12;$('clock').replaceChildren(document.createTextNode(`${pad(h)}:${pad(now.m)}`),make('small','',now.h>=12?'PM':'AM'));
    $('clock-date').textContent=dateLabel(now.key);
    $('greeting').textContent=`${C.name} · ${now.h<12?'Good morning':now.h<18?'Good afternoon':'Good evening'}`;
    const today=selected===now.key;
    const ci=today?events.findIndex(e=>e.a<=now.minutes&&now.minutes<e.b):-1;
    const ni=today?events.findIndex(e=>e.a>now.minutes):-1;
    const pct=today?Math.floor(now.minutes/1440*100):selected<now.key?100:0;
    $('day-progress').style.width=`${pct}%`;$('day-progress-text').textContent=today?`全天已过 ${pct}%`:selected<now.key?'历史日程':'未来日程';
    eventRows.forEach(({row,tag},i)=>{const past=selected<now.key||(today&&events[i].b<=now.minutes);row.classList.toggle('past',past);row.classList.toggle('current',i===ci);row.classList.toggle('next',i===ni);tag.textContent=i===ci?'进行中':i===ni?'下一项':'';});
    renderFocus(now,ci,ni);
  }
  renderDate();tick();setInterval(tick,1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
})();

