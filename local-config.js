/* Import personal settings only into this browser. No network requests. */
(() => {
  const key = 'personal-dashboard:private-config:v1';
  const valid = c => {
    const str = x => typeof x === 'string';
    const time = x => str(x) && /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(x);
    const blocks = a => Array.isArray(a) && a.every(e => e && time(e.start) && time(e.end) && e.start < e.end && str(e.title) && str(e.category));
    if (!c || !str(c.name) || !c.annual || !str(c.annual.title) || !str(c.annual.subtitle) || !Array.isArray(c.annual.goals) || !c.annual.goals.every(str) || !c.categories || !Object.values(c.categories).every(v=>v && str(v.label) && /^#[0-9a-f]{6}$/i.test(v.color)) || !c.schedule || !Array.from({length:7},(_,d)=>c.schedule[d]).every(blocks) || !c.dayThemes || !Array.isArray(c.habits) || !c.habits.every(h=>h && str(h.id) && str(h.label) && (!h.days || Array.isArray(h.days))) || !Object.values(c.overrides||{}).every(blocks)) return false;
    try {new Intl.DateTimeFormat('en-US',{timeZone:c.timeZone||undefined});} catch {return false;}
    return true;
  };
  try {const saved=JSON.parse(localStorage.getItem(key));if(valid(saved))window.DASHBOARD_CONFIG=saved;} catch {}
  const input=document.getElementById('config-file');
  document.getElementById('import-config').addEventListener('click',()=>input.click());
  input.addEventListener('change',async()=>{
    const f=input.files[0]; if(!f)return;
    try {if(f.size>1000000)throw Error('文件过大'); const c=JSON.parse(await f.text()); if(!valid(c))throw Error('配置格式不正确');localStorage.setItem(key,JSON.stringify(c));location.reload();}
    catch(e){alert('导入失败：'+e.message);input.value='';}
  });
  document.getElementById('reset-config').addEventListener('click',()=>{if(confirm('移除本机个人配置，恢复示例日程？打卡记录不受影响。')){try{localStorage.removeItem(key);location.reload();}catch(e){alert('无法删除本机配置：'+e.message);}}});
})();
