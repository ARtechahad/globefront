const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?m+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago"};
const themeBtn=document.querySelector("#theme");
if(localStorage.gfTheme)document.documentElement.dataset.theme=localStorage.gfTheme;
if(themeBtn)themeBtn.onclick=()=>{const d=document.documentElement.dataset.theme==="dark"?"":"dark";document.documentElement.dataset.theme=d;localStorage.gfTheme=d};
/* Stale-while-revalidate: saved headlines render instantly, fresh ones
   fetch in the background behind a clear indicator pill. */
const pill=document.createElement("div");
pill.id="gf-refresh";pill.setAttribute("role","status");pill.setAttribute("aria-live","polite");
pill.innerHTML='<span class="gf-spin" aria-hidden="true"></span><span class="gf-msg"></span>';
document.body.appendChild(pill);
let pillTimer,loading=false,firstLoad=true,hasContent=false;
function showPill(msg,state){clearTimeout(pillTimer);pill.className="show"+(state?" "+state:"");
 pill.querySelector(".gf-msg").textContent=msg}
function hidePill(ms){clearTimeout(pillTimer);pillTimer=setTimeout(()=>{pill.className=""},ms)}
function readCache(){try{const d=JSON.parse(localStorage.gfNews||"null");
 return d&&Array.isArray(d.articles)&&d.articles.length?d:null}catch{return null}}
function applyData(d){
 const all=d.articles||[];hasContent=all.length>0;
 const u=document.querySelector("#updated");
 if(u)u.textContent="Updated "+ago(Date.parse(d.updated)||Date.now()).replace("m ago"," min ago")+" · auto-refreshes every 5 min";
 const tick=document.querySelector("#ticker");
 if(tick)tick.textContent=all.slice(0,8).map(a=>a.title).join("  •  ");
 const box=document.querySelector("#catnews");
 if(box){
  const cat=box.dataset.cat;
  const items=all.filter(a=>a.cat===cat).slice(0,18);
  box.innerHTML=items.length?items.map(a=>`<article class="card"><a class="cardlink" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">
   ${a.img?`<img loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" decoding="async" src="${esc(a.img)}" alt="${esc(a.title)}">`:""}
   <div class="p"><div class="meta">${a.outlets&&a.outlets.length>1?`<span class="badge">${a.outlets.length} outlets reporting</span> `:""}${esc(a.cat)} · ${esc(a.source)} · ${ago(a.date)}${Date.now()-a.date>7*864e5?" · Archive":""}</div>
   <h3>${esc(a.title)}</h3><p class="muted">${esc(a.desc)}</p>
   <p class="readmore">Read full report at ${esc(a.source)} →</p></div></a></article>`).join("")
  :`<p>No ${esc(cat)} headlines right now — see <a href="/">today's trending news</a>.</p>`;
 }
}
function skeleton(){const box=document.querySelector("#catnews");if(!box)return;
 const sk='<div class="skel" aria-hidden="true"><div class="sk-img"></div><div class="sk-body"><div class="sk-line w40"></div><div class="sk-line big w90"></div><div class="sk-line w70"></div></div></div>';
 box.innerHTML=sk+sk+sk}
async function loadPage(){
 if(loading)return;loading=true;
 const cached=readCache();
 if(firstLoad){
  if(cached){applyData(cached);
   showPill("Showing saved headlines — fetching the latest news, new stories in a few seconds…")}
  else{skeleton();showPill("Fetching the latest headlines — new news in a few seconds…")}
 }else showPill("Refreshing headlines…");
 try{
  const c=new AbortController();const t=setTimeout(()=>c.abort(),8000);
  let d;try{const r=await fetch("/api/news",{signal:c.signal,cache:"default"});if(!r.ok)throw 0;d=await r.json()}finally{clearTimeout(t)}
  try{localStorage.gfNews=JSON.stringify(d)}catch{}
  applyData(d);
  const box=document.querySelector("#catnews");
  if(box){box.classList.remove("gf-fade");void box.offsetWidth;box.classList.add("gf-fade")}
  if(firstLoad){showPill("Updated just now — you're reading the latest headlines","done");hidePill(2400)}
  else hidePill(300);
 }catch(e){
  if(cached||hasContent){showPill("Couldn't load the latest news — showing saved headlines for now","err");hidePill(4500)}
  else{const box=document.querySelector("#catnews");
   if(box)box.innerHTML='<p>Headlines could not load. <button onclick="location.reload()">Retry</button></p>';
   showPill("Couldn't load headlines — check your connection and retry","err");hidePill(5000)}
 }finally{loading=false;firstLoad=false}
}
loadPage();setInterval(()=>{if(!document.hidden)loadPage()},300000);
