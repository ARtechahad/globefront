const $=s=>document.querySelector(s),esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CATS=["All","World","Pakistan","Politics","Business","Sports","Technology","Entertainment"];
let ALL=[],cat="All",q="",shown=12;
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?m+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago"};
function card(a,i){return `<article class="card" data-i="${i}" tabindex="0" aria-label="${esc(a.title)}">
 ${a.img?`<img loading="${i<2?"eager":"lazy"}" fetchpriority="${i===0?"high":"auto"}" referrerpolicy="no-referrer" onerror="this.remove()" decoding="async" src="${esc(a.img)}" alt="${esc(a.title)}">`:""}
 <div class="p"><div class="meta">${a.outlets.length>1?`<span class="badge">${a.outlets.length} outlets reporting</span> `:""}${esc(a.cat)} · ${esc(a.source)} · ${ago(a.date)}</div>
 <h3>${esc(a.title)}</h3><p class="muted">${esc(a.desc)}</p></div></article>`}
const WEEK=7*864e5;const fresh=()=>ALL.filter(a=>Date.now()-a.date<=WEEK);function filtered(){return fresh().filter(a=>(cat==="All"||a.cat===cat)&&(!q||(a.title+" "+a.desc+" "+a.cat).toLowerCase().includes(q)))}
function render(){
 const f=filtered();
 $("#hero").innerHTML=f.slice(0,2).map(a=>card(a,ALL.indexOf(a))).join("")||"<p>No stories found.</p>";
 $("#rising").innerHTML=f.slice(2,8).map(a=>card(a,ALL.indexOf(a))).join("");
 $("#originals").innerHTML=fresh().slice(0,3).map(a=>`<article class="card" data-i="${ALL.indexOf(a)}" tabindex="0"><div class="p">
  <div class="meta">GlobeFront Briefing · ${esc(a.cat)}</div><h3>${esc(a.title)} — what we know</h3>
  <p>${esc(a.desc||"Developing story.")}</p><p class="muted">Reported by ${esc(a.outlets.join(", "))}. GlobeFront summary; full report at source.</p></div></article>`).join("");
 $("#latest").innerHTML=f.slice(8,8+shown).map(a=>card(a,ALL.indexOf(a))).join("");
 $("#wire").innerHTML=fresh().slice(0,15).map(a=>`<li><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${esc(a.title)}</a>
  <span class="meta"> — ${esc(a.source)} · ${ago(a.date)}</span></li>`).join("");
 const old=ALL.filter(a=>Date.now()-a.date>WEEK);const groups={};old.forEach(a=>{const d=new Date(a.date).toDateString();(groups[d]=groups[d]||[]).push(a)});
 $("#archive").innerHTML=old.length?Object.entries(groups).map(([d,items])=>`<h3>${esc(d)}</h3><ul class="wire">${items.map(a=>`<li><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${esc(a.title)}</a> <span class="meta">Archive · ${esc(a.source)} · ${ago(a.date)}</span></li>`).join("")}</ul>`).join(""):"<p class=muted>No archived headlines right now — everything is within 7 days.</p>";
 document.querySelectorAll(".card[data-i]").forEach(c=>{c.onclick=()=>open(+c.dataset.i);
  c.onkeydown=e=>{if(e.key==="Enter")open(+c.dataset.i)}});
}
function open(i){const a=ALL[i];if(!a)return;const r=$("#reader");const share=encodeURIComponent(a.title+" — via GlobeFront");
 r.innerHTML=`<div class="inner"><button class="close" aria-label="Close" onclick="document.querySelector('#reader').hidden=true">×</button>
 <p class="meta">${esc(a.cat)} · ${esc(a.source)} · ${new Date(a.date).toLocaleString()}</p><h2>${esc(a.title)}</h2>
 ${a.img?`<img referrerpolicy="no-referrer" onerror="this.remove()" src="${esc(a.img)}" alt="${esc(a.title)}">`:""}
 <h3>In brief</h3><p>${esc(a.desc||"This is a developing story. Details are being confirmed.")}</p>
 <h3>Key facts</h3><ul><li>Category: ${esc(a.cat)}</li><li>Reported by: ${esc(a.outlets.join(", "))}</li><li>Updated: ${ago(a.date)}</li></ul>
 <h3>FAQ</h3><p><b>What happened?</b> ${esc(a.title)}.</p><p><b>Where can I read the full report?</b> At the original source below.</p>
 <p><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer"><b>Read the full original report at ${esc(a.source)} →</b></a></p>
 <div class="share"><a target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${share}">WhatsApp</a>
 <a target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?text=${share}">X</a>
 <a target="_blank" rel="noopener noreferrer" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}">Facebook</a><a target="_blank" rel="noopener noreferrer" href="https://t.me/share/url?url=${encodeURIComponent(location.href)}&text=${share}">Telegram</a></div>
 <h3>Related stories</h3><ul>${ALL.filter(x=>x!==a&&x.cat===a.cat).slice(0,4).map(x=>`<li><a href="${esc(x.link)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a> <span class="meta">${esc(x.source)} · ${ago(x.date)}</span></li>`).join("")}</ul>
 <p>More on GlobeFront: <a href="/${esc(a.cat.toLowerCase())}/">${esc(a.cat)} news</a> · <a href="/free-tools/">Free Tools</a> · <a href="/trending/">Trending</a></p></div>`;
 r.hidden=false;r.scrollTop=0;
 const ld=document.createElement("script");ld.type="application/ld+json";
 ld.textContent=JSON.stringify({"@context":"https://schema.org","@type":"NewsArticle",headline:a.title,description:a.desc,
  datePublished:new Date(a.date).toISOString(),author:{"@type":"Organization",name:"GlobeFront"},publisher:{"@type":"Organization",name:"GlobeFront"},image:a.img||undefined});
 document.head.appendChild(ld);
}
$("#cats").innerHTML=CATS.map(c=>`<button data-c="${c}" class="${c==="All"?"on":""}">${c}</button>`).join("");
$("#cats").onclick=e=>{if(e.target.dataset.c){cat=e.target.dataset.c;shown=12;
 document.querySelectorAll("#cats button").forEach(b=>b.classList.toggle("on",b.dataset.c===cat));render()}};
let deb;$("#search").oninput=e=>{clearTimeout(deb);deb=setTimeout(()=>{q=e.target.value.trim().toLowerCase().slice(0,80);render()},250)};
$("#more").onclick=()=>{shown+=12;render()};
$("#theme").onclick=()=>{const d=document.documentElement.dataset.theme==="dark"?"":"dark";
 document.documentElement.dataset.theme=d;localStorage.gfTheme=d};
if(localStorage.gfTheme)document.documentElement.dataset.theme=localStorage.gfTheme;
$("#nl").onsubmit=e=>{e.preventDefault();$("#nlmsg").textContent="You're on the list. Welcome to the frontline!";e.target.reset()};
async function strip(){try{
 const cities=[["Karachi",24.86,67],["Lahore",31.55,74.34],["Islamabad",33.72,73.04],["Dubai",25.2,55.27],["London",51.5,-.12],["New York",40.71,-74]];
 const w=await Promise.all(cities.map(async([n,la,lo])=>{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m`);
  const j=await r.json();return `${n} ${Math.round(j.current.temperature_2m)}°C`}));
 let btc="";try{const r=await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd");
  btc=" · Bitcoin $"+(await r.json()).bitcoin.usd.toLocaleString()}catch{}
 $("#strip").textContent="🌦 "+w.join(" · ")+btc;
}catch{$("#strip").textContent=""}}
let lastUpd=0,loading=false,firstLoad=true;
/* Stale-while-revalidate: saved headlines render instantly, fresh ones
   fetch in the background behind a clear indicator pill. */
const pill=document.createElement("div");
pill.id="gf-refresh";pill.setAttribute("role","status");pill.setAttribute("aria-live","polite");
pill.innerHTML='<span class="gf-spin" aria-hidden="true"></span><span class="gf-msg"></span>';
document.body.appendChild(pill);
let pillTimer;
function showPill(msg,state){clearTimeout(pillTimer);pill.className="show"+(state?" "+state:"");
 pill.querySelector(".gf-msg").textContent=msg}
function hidePill(ms){clearTimeout(pillTimer);pillTimer=setTimeout(()=>{pill.className=""},ms)}
function stamp(d){lastUpd=Date.parse(d.updated)||Date.now();const el=$("#updated");
 if(el)el.textContent="Updated "+ago(lastUpd).replace("m ago"," min ago").replace("h ago"," hr ago")+" · auto-refreshes every 5 min"}
setInterval(()=>{const el=$("#updated");if(el&&lastUpd)el.textContent="Updated "+ago(lastUpd).replace("m ago"," min ago").replace("h ago"," hr ago")+" · auto-refreshes every 5 min"},60000);
function readCache(){try{const d=JSON.parse(localStorage.gfNews||"null");
 return d&&Array.isArray(d.articles)&&d.articles.length?d:null}catch{return null}}
function applyData(d){ALL=[...new Map((d.articles||[]).map(a=>[a.title.toLowerCase().trim(),a])).values()];
 stamp(d);
 $("#ticker").textContent=ALL.slice(0,8).map(a=>a.title).join("  •  ");
 $("#chips").innerHTML=(d.topics||[]).map(t=>`<button data-t="${esc(t)}">#${esc(t)}</button>`).join("");
 $("#chips").onclick=e=>{if(e.target.dataset.t){q=e.target.dataset.t.toLowerCase();$("#search").value=e.target.dataset.t;render()}};
 render();}
function skeleton(){const sk='<div class="skel" aria-hidden="true"><div class="sk-img"></div><div class="sk-body"><div class="sk-line w40"></div><div class="sk-line big w90"></div><div class="sk-line w70"></div></div></div>';
 $("#hero").innerHTML=sk+sk;$("#rising").innerHTML=sk+sk+sk;
 $("#originals").innerHTML=sk+sk+sk;$("#latest").innerHTML=sk+sk+sk;
 $("#wire").innerHTML='<li class="muted">Loading the latest headlines…</li>'}
async function fetchNews(){const c=new AbortController();const t=setTimeout(()=>c.abort(),8000);
 try{const r=await fetch("/api/news",{signal:c.signal,cache:"default"});if(!r.ok)throw 0;return await r.json()}finally{clearTimeout(t)}}
async function loadNews(){
 if(loading)return;loading=true;
 const cached=readCache();
 if(firstLoad){
  const q0=new URLSearchParams(location.search).get("q");
  if(q0){q=q0.toLowerCase();$("#search").value=q0}
  if(cached){applyData(cached);
   showPill("Showing saved headlines — fetching the latest news, new stories in a few seconds…")}
  else{skeleton();showPill("Fetching the latest headlines — new news in a few seconds…")}
 }else showPill("Refreshing headlines…");
 try{
  const d=await fetchNews();
  try{localStorage.gfNews=JSON.stringify(d)}catch{}
  applyData(d);
  const hero=$("#hero");hero.classList.remove("gf-fade");void hero.offsetWidth;hero.classList.add("gf-fade");
  if(firstLoad){showPill("Updated just now — you're reading the latest headlines","done");hidePill(2400)}
  else hidePill(300);
 }catch(e){
  if(cached||ALL.length){showPill("Couldn't load the latest news — showing saved headlines for now","err");hidePill(4500);
   const u=$("#updated");if(u)u.textContent="Showing last saved headlines — reconnecting…"}
  else{$("#hero").innerHTML='<p>Headlines could not load. <button onclick="location.reload()">Retry</button></p>';
   $("#rising").innerHTML="";$("#originals").innerHTML="";$("#latest").innerHTML="";$("#wire").innerHTML="";
   $("#ticker").textContent="GlobeFront — News From the Frontline";
   $("#updated").textContent="Connection slow — tap Retry";
   showPill("Couldn't load headlines — check your connection and retry","err");hidePill(5000)}
 }finally{loading=false;firstLoad=false}
}
loadNews();
setInterval(()=>{if(!document.hidden)loadNews()},300000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-lastUpd>300000)loadNews()});
setTimeout(()=>{if("requestIdleCallback"in window)requestIdleCallback(strip,{timeout:3000});else strip()},2500);
