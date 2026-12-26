const $=s=>document.querySelector(s),esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const CATS=["All","World","Pakistan","Politics","Business","Sports","Technology","Entertainment"];
let ALL=[],cat="All",q="",shown=24;
const ago=t=>{const m=Math.max(1,Math.round((Date.now()-t)/6e4));return m<60?m+"m ago":Math.round(m/60)+"h ago"};
function card(a,i){return `<article class="card" data-i="${i}" tabindex="0" aria-label="${esc(a.title)}">
 ${a.img?`<img loading="lazy" src="${esc(a.img)}" alt="${esc(a.title)}">`:""}
 <div class="p"><div class="meta">${a.outlets.length>1?`<span class="badge">${a.outlets.length} outlets reporting</span> `:""}${esc(a.cat)} · ${esc(a.source)} · ${ago(a.date)}</div>
 <h3>${esc(a.title)}</h3><p class="muted">${esc(a.desc)}</p></div></article>`}
function filtered(){return ALL.filter(a=>(cat==="All"||a.cat===cat)&&(!q||(a.title+" "+a.desc+" "+a.cat).toLowerCase().includes(q)))}
function render(){
 const f=filtered();
 $("#hero").innerHTML=f.slice(0,2).map(a=>card(a,ALL.indexOf(a))).join("")||"<p>No stories found.</p>";
 $("#rising").innerHTML=f.slice(2,8).map(a=>card(a,ALL.indexOf(a))).join("");
 $("#originals").innerHTML=ALL.slice(0,3).map(a=>`<article class="card" data-i="${ALL.indexOf(a)}" tabindex="0"><div class="p">
  <div class="meta">GlobeFront Briefing · ${esc(a.cat)}</div><h3>${esc(a.title)} — what we know</h3>
  <p>${esc(a.desc||"Developing story.")}</p><p class="muted">Reported by ${esc(a.outlets.join(", "))}. GlobeFront summary; full report at source.</p></div></article>`).join("");
 $("#latest").innerHTML=f.slice(8,8+shown).map(a=>card(a,ALL.indexOf(a))).join("");
 $("#wire").innerHTML=ALL.slice(0,15).map(a=>`<li><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">${esc(a.title)}</a>
  <span class="meta"> — ${esc(a.source)} · ${ago(a.date)}</span></li>`).join("");
 document.querySelectorAll(".card").forEach(c=>{c.onclick=()=>open(+c.dataset.i);
  c.onkeydown=e=>{if(e.key==="Enter")open(+c.dataset.i)}});
}
function open(i){const a=ALL[i];if(!a)return;const r=$("#reader");const share=encodeURIComponent(a.title+" — via GlobeFront");
 r.innerHTML=`<div class="inner"><button class="close" aria-label="Close" onclick="document.querySelector('#reader').hidden=true">×</button>
 <p class="meta">${esc(a.cat)} · ${esc(a.source)} · ${new Date(a.date).toLocaleString()}</p><h2>${esc(a.title)}</h2>
 ${a.img?`<img src="${esc(a.img)}" alt="${esc(a.title)}">`:""}
 <h3>In brief</h3><p>${esc(a.desc||"This is a developing story. Details are being confirmed.")}</p>
 <h3>Key facts</h3><ul><li>Category: ${esc(a.cat)}</li><li>Reported by: ${esc(a.outlets.join(", "))}</li><li>Updated: ${ago(a.date)}</li></ul>
 <h3>FAQ</h3><p><b>What happened?</b> ${esc(a.title)}.</p><p><b>Where can I read the full report?</b> At the original source below.</p>
 <p><a href="${esc(a.link)}" target="_blank" rel="noopener noreferrer"><b>Read the full original report at ${esc(a.source)} →</b></a></p>
 <div class="share"><a target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${share}">WhatsApp</a>
 <a target="_blank" rel="noopener noreferrer" href="https://twitter.com/intent/tweet?text=${share}">X</a>
 <a target="_blank" rel="noopener noreferrer" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}">Facebook</a></div></div>`;
 r.hidden=false;r.scrollTop=0;
 const ld=document.createElement("script");ld.type="application/ld+json";
 ld.textContent=JSON.stringify({"@context":"https://schema.org","@type":"NewsArticle",headline:a.title,description:a.desc,
  datePublished:new Date(a.date).toISOString(),author:{"@type":"Organization",name:"GlobeFront"},publisher:{"@type":"Organization",name:"GlobeFront"},image:a.img||undefined});
 document.head.appendChild(ld);
}
$("#cats").innerHTML=CATS.map(c=>`<button data-c="${c}" class="${c==="All"?"on":""}">${c}</button>`).join("");
$("#cats").onclick=e=>{if(e.target.dataset.c){cat=e.target.dataset.c;shown=24;
 document.querySelectorAll("#cats button").forEach(b=>b.classList.toggle("on",b.dataset.c===cat));render()}};
let deb;$("#search").oninput=e=>{clearTimeout(deb);deb=setTimeout(()=>{q=e.target.value.trim().toLowerCase().slice(0,80);render()},250)};
$("#more").onclick=()=>{shown+=24;render()};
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
fetch("/api/news").then(r=>r.json()).then(d=>{ALL=d.articles||[];
 $("#ticker").textContent=ALL.slice(0,8).map(a=>a.title).join("  •  ");
 $("#chips").innerHTML=(d.topics||[]).map(t=>`<button data-t="${esc(t)}">#${esc(t)}</button>`).join("");
 $("#chips").onclick=e=>{if(e.target.dataset.t){q=e.target.dataset.t.toLowerCase();$("#search").value=e.target.dataset.t;render()}};
 const q0=new URLSearchParams(location.search).get("q");if(q0){q=q0.toLowerCase();$("#search").value=q0}
 render();
}).catch(()=>{$("#hero").innerHTML="<p>News is refreshing — please reload in a moment.</p>"});
strip();
