// GlobeFront news API: aggregates public RSS headlines (credited + linked, never copied),
// ranks trending by cross-source coverage + freshness, caches at the edge.
const FEEDS=[
 ["BBC News","World","https://feeds.bbci.co.uk/news/world/rss.xml"],
 ["BBC News","Business","https://feeds.bbci.co.uk/news/business/rss.xml"],
 ["BBC News","Sports","https://feeds.bbci.co.uk/sport/rss.xml"],
 ["BBC News","Technology","https://feeds.bbci.co.uk/news/technology/rss.xml"],
 ["BBC News","Entertainment","https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml"],
 ["Al Jazeera","World","https://www.aljazeera.com/xml/rss/all.xml"],
 ["Dawn","Pakistan","https://www.dawn.com/feeds/home"],
 ["The Guardian","World","https://www.theguardian.com/world/rss"],
 ["The Guardian","Politics","https://www.theguardian.com/politics/rss"],
 ["Express Tribune","Pakistan","https://tribune.com.pk/feed/home"],
];
const PINNED=[{title:"Russia Strikes Ukraine: 4 Killed, Kyiv Blackout as Zelensky Warns of Massive Strike",link:"/articles/russia-strikes-ukraine-kyiv-blackout-zelensky-warning/",desc:"Russian overnight strikes killed at least 4 people in Zaporizhzhia and Zhytomyr region and pushed Kyiv back into emergency blackouts, officials said on 28 December 2026. President Zelensky warned Russia is readying a new massive strike, possibly up to 70 missiles, before the New Year truce.",img:"",source:"GlobeFront",date:Date.parse("2026-12-28T22:30:00Z"),cat:"World",outlets:["GlobeFront"]},{title:"Putin Apologises to Finland After Russian Kh-101 Missile Shot Down in NATO Airspace",link:"/articles/putin-apologises-finland-kh101-missile-nato/",desc:"Vladimir Putin phoned Finland's President Alexander Stubb, admitted a Russian Kh-101 cruise missile violated Finnish airspace, blamed a technical malfunction and apologised. Finland shot the missile down over Pyhajarvi on 23 December 2026.",img:"",source:"GlobeFront",date:Date.parse("2026-12-28T21:30:00Z"),cat:"World",outlets:["GlobeFront"]},{title:"US Strikes Cuba: Trump Says Precision Strike Hit Havana Port — What We Know",link:"/articles/us-strikes-cuba-havana-explained/",desc:"Trump said US Southern Command destroyed a military facility and naval shipyard at the Port of Havana. Casualties unknown; claims not independently verified. GlobeFront explainer: confirmed vs claimed.",img:"",source:"GlobeFront",date:Date.parse("2026-12-28T08:57:01Z"),cat:"World",outlets:["GlobeFront"]}];
const clean=s=>(s||"").replace(/<!\[CDATA\[|\]\]>/g,"").replace(/<[^>]+>/g," ")
 .replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/\s+/g," ").trim();
const pick=(x,t)=>{const m=x.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`,"i"));return m?clean(m[1]):""};
function catFor(title,desc,base){
 const t=(title+" "+desc).toLowerCase();
 if(/pakistan|karachi|lahore|islamabad|imran khan|pti|pml|ppp/.test(t))return"Pakistan";
 if(/election|parliament|president|prime minister|government|senate|minister|trump|biden/.test(t))return"Politics";
 if(/cricket|football|tennis|olympic|world cup|match|goal|wicket/.test(t))return"Sports";
 if(/market|stock|oil|gold|economy|inflation|bank|trade|dollar|rupee/.test(t))return"Business";
 if(/\bai\b|iphone|google|microsoft|tech|chip|space|nasa|cyber/.test(t))return"Technology";
 if(/film|movie|music|actor|celebrity|festival/.test(t))return"Entertainment";
 return base;
}
async function feed([source,base,url]){
 try{
  const r=await fetch(url,{headers:{"user-agent":"GlobeFront/1.0 (+https://globefront.pages.dev)"},cf:{cacheTtl:300,cacheEverything:true}});
  if(!r.ok)return[];
  const xml=await r.text();
  return [...xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)].slice(0,25).map(m=>{
   const x=m[1],title=pick(x,"title"),link=pick(x,"link"),desc=pick(x,"description").slice(0,180);
   const img=(x.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i)||x.match(/<enclosure[^>]+url="([^"]+)"/i)||[])[1]||"";
   const date=Date.parse(pick(x,"pubDate"))||Date.now();
   return{title,link,desc,img:img.replace(/^http:/,"https:").replace("/standard/1024/","/standard/640/").replace("/standard/976/","/standard/640/").replace(/([?&]width=)\d+/,"$1640"),source,date,cat:catFor(title,desc,base)};
  }).filter(a=>a.title&&/^https?:\/\//.test(a.link));
 }catch{return[]}
}
async function onRequestGet({request,ctx}){
 const cache=caches.default,key=new Request(new URL("/api/news",request.url));
 const hit=await cache.match(key); if(hit&&Date.now()-Number(hit.headers.get("x-gf-generated")||0)<300000)return hit;
 const all=(await Promise.all(FEEDS.map(feed))).flat();
 const seen=new Map();
 for(const a of all){
  const k=a.title.toLowerCase().replace(/[^a-z0-9 ]/g,"").split(" ").filter(w=>w.length>3).slice(0,6).join(" ");
  if(seen.has(k)){const e=seen.get(k);if(!e.outlets.includes(a.source))e.outlets.push(a.source);if(!e.img&&a.img)e.img=a.img;}
  else seen.set(k,{...a,outlets:[a.source]});
 }
 const now=Date.now();
 const articles=[...PINNED.filter(a=>now-a.date<864e5),...seen.values()].map(a=>({...a,_s:a.outlets.length*10+Math.max(0,24-(now-a.date)/36e5)+(a.img?2:0)+(a.source==="GlobeFront"?(now-a.date<216e5?60:30):0)}))
  .sort((x,y)=>y._s-x._s).slice(0,140).map(({_s,...a})=>a);
 const words={};
 for(const a of articles.slice(0,80))for(const w of a.title.split(/\W+/))
  if(w.length>3&&/^[A-Z]/.test(w)&&!/^(The|This|That|With|From|After|Over|Under|News|Live)$/.test(w))words[w]=(words[w]||0)+1;
 const topics=[...new Set(["Cuba","Havana","Trump",...Object.entries(words).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([t])=>t)])].slice(0,12);
 const body=JSON.stringify({updated:new Date().toISOString(),topics,articles});
 const res=new Response(body,{headers:{"content-type":"application/json","cache-control":"public,max-age=60,s-maxage=300,stale-while-revalidate=600,stale-if-error=3600","x-content-type-options":"nosniff","x-gf-generated":String(Date.now())}});
 if(ctx&&ctx.waitUntil)ctx.waitUntil(cache.put(key,res.clone()));else await cache.put(key,res.clone());
 return res;
}
export default { async fetch(request, env, ctx){
  try{
    const url=new URL(request.url);
    if(url.pathname==="/api/news") return await onRequestGet({request,env,ctx});
    if(/^\/(admin|games|games-benchmark|free-movies|submit-article|embed)(\/|$)/.test(url.pathname)) return new Response("Gone",{status:410,headers:{"x-robots-tag":"noindex"}});
    return await env.ASSETS.fetch(request);
  }catch(e){
    const url=new URL(request.url);
    if(url.pathname==="/api/news") return Response.json({updated:new Date().toISOString(),topics:[],articles:[]},{headers:{"cache-control":"no-store"}});
    return new Response("Temporarily unavailable",{status:503});
  }
}};
