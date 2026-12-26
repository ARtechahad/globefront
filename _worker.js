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
  const r=await fetch(url,{headers:{"user-agent":"GlobeFront/1.0 (+https://globefront.pages.dev)"},cf:{cacheTtl:900,cacheEverything:true}});
  if(!r.ok)return[];
  const xml=await r.text();
  return [...xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/gi)].slice(0,25).map(m=>{
   const x=m[1],title=pick(x,"title"),link=pick(x,"link"),desc=pick(x,"description").slice(0,320);
   const img=(x.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i)||x.match(/<enclosure[^>]+url="([^"]+)"/i)||[])[1]||"";
   const date=Date.parse(pick(x,"pubDate"))||Date.now();
   return{title,link,desc,img:img.replace(/^http:/,"https:"),source,date,cat:catFor(title,desc,base)};
  }).filter(a=>a.title&&/^https?:\/\//.test(a.link));
 }catch{return[]}
}
async function onRequestGet({request}){
 const cache=caches.default,key=new Request(new URL("/api/news",request.url));
 const hit=await cache.match(key); if(hit)return hit;
 const all=(await Promise.all(FEEDS.map(feed))).flat();
 const seen=new Map();
 for(const a of all){
  const k=a.title.toLowerCase().replace(/[^a-z0-9 ]/g,"").split(" ").filter(w=>w.length>3).slice(0,6).join(" ");
  if(seen.has(k)){const e=seen.get(k);if(!e.outlets.includes(a.source))e.outlets.push(a.source);if(!e.img&&a.img)e.img=a.img;}
  else seen.set(k,{...a,outlets:[a.source]});
 }
 const now=Date.now();
 const articles=[...seen.values()].map(a=>({...a,
   score:a.outlets.length*10+Math.max(0,24-(now-a.date)/36e5)+(a.img?2:0)}))
  .sort((x,y)=>y.score-x.score).slice(0,220);
 const words={};
 for(const a of articles.slice(0,80))for(const w of a.title.split(/\W+/))
  if(w.length>3&&/^[A-Z]/.test(w)&&!/^(The|This|That|With|From|After|Over|Under|News|Live)$/.test(w))words[w]=(words[w]||0)+1;
 const topics=Object.entries(words).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([t])=>t);
 const body=JSON.stringify({updated:new Date().toISOString(),topics,articles});
 const res=new Response(body,{headers:{"content-type":"application/json","cache-control":"public,max-age=300,s-maxage=900","x-content-type-options":"nosniff"}});
 await cache.put(key,res.clone());
 return res;
}

export default { async fetch(request, env, ctx){
  const url=new URL(request.url);
  if(url.pathname==="/api/news") return onRequestGet({request,env,ctx});
  return env.ASSETS.fetch(request);
}};
