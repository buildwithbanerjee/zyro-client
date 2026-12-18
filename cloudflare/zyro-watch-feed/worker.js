const ORIGIN = "https://zyro-client.pages.dev";
const TAG = /(?:^|[^\w-])#zyro-client(?![\w-])/i;
function cors(extra = {}) { return { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Vary": "Origin", ...extra }; }
function decode(s) { return s.replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'"); }
function xml(text, tag) { const m=text.match(new RegExp("<"+tag+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+tag+">","i")); return m?decode(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").trim()):""; }
function clean(s) { return s.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim(); }
async function resolveChannel(handle) {
 const response=await fetch("https://www.youtube.com/"+handle,{headers:{"User-Agent":"Mozilla/5.0 (compatible; ZyroWatch/1.0)"}});
 if(!response.ok) throw new Error("YouTube channel lookup failed: "+response.status);
 const html=await response.text(); const id=html.match(/"externalId"\s*:\s*"(UC[\w-]{22})"/)||html.match(/"channelId"\s*:\s*"(UC[\w-]{22})"/);
 if(!id) throw new Error("Could not resolve channel ID for "+handle); return id[1];
}
async function syncChannel(env,channel) {
 let channelId=channel.channel_id; if(channelId.startsWith("pending-")) channelId=await resolveChannel(channel.handle);
 const response=await fetch("https://www.youtube.com/feeds/videos.xml?channel_id="+encodeURIComponent(channelId),{headers:{"User-Agent":"ZyroWatch/1.0"}});
 if(!response.ok) throw new Error("YouTube feed failed for "+channel.handle+": "+response.status);
 const feed=await response.text(); const channelName=clean(xml(feed,"name"))||channel.display_name||channel.handle;
 const entries=[...feed.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(x=>x[1]);
 if(channelId!==channel.channel_id) await env.DB.prepare("DELETE FROM watch_channels WHERE channel_id=?").bind(channel.channel_id).run();
 await env.DB.prepare("INSERT INTO watch_channels(channel_id,handle,display_name,active) VALUES(?,?,?,1) ON CONFLICT(channel_id) DO UPDATE SET handle=excluded.handle,display_name=excluded.display_name,active=1").bind(channelId,channel.handle,channelName).run();
 let published=0;
 for(const entry of entries) {
  const videoId=xml(entry,"yt:videoId"); if(!videoId) continue;
  const title=clean(xml(entry,"title")); const description=clean(xml(entry,"media:description")||xml(entry,"description"));
  if(!TAG.test(title)&&!TAG.test(description)) continue;
  const publishedAt=xml(entry,"published"); const thumb=(entry.match(/<media:thumbnail[^>]*url=["']([^"']+)["']/i)||[])[1]||"https://i.ytimg.com/vi/"+videoId+"/hqdefault.jpg";
  const author=clean(xml(entry,"name"))||channelName;
  const result=await env.DB.prepare("INSERT OR IGNORE INTO watch_videos(video_id,channel_id,title,description,published_at,thumbnail_url,channel_name,video_url) VALUES(?,?,?,?,?,?,?,?)").bind(videoId,channelId,title,description,publishedAt,thumb,author,"https://www.youtube.com/watch?v="+videoId).run();
  published+=result.meta?.changes||0;
 }
 return {channel:channel.handle,scanned:entries.length,published};
}
async function syncAll(env) {
 const {results}=await env.DB.prepare("SELECT channel_id,handle,display_name FROM watch_channels WHERE active=1").all(); const outcomes=[];
 for(const channel of results||[]) { try { outcomes.push(await syncChannel(env,channel)); } catch(error) { console.error("Zyro Watch sync failed",channel.handle,error); outcomes.push({channel:channel.handle,error:String(error)}); } }
 await env.DB.prepare("INSERT INTO watch_sync_state(key,value,updated_at) VALUES('last_sync',?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(JSON.stringify(outcomes)).run(); return outcomes;
}
export default {
 async fetch(request,env,ctx) {
  const url=new URL(request.url); if(request.method==="OPTIONS") return new Response(null,{headers:cors()});
  if(url.pathname==="/health") return Response.json({ok:true,service:"zyro-watch-feed",tag:"#zyro-client"},{headers:cors()});
  if(url.pathname==="/videos"&&request.method==="GET") {
   const state=await env.DB.prepare("SELECT value,updated_at FROM watch_sync_state WHERE key='last_sync'").first(); if(!state) ctx.waitUntil(syncAll(env));
   const limit=Math.min(60,Math.max(1,Number(url.searchParams.get("limit"))||30));
   const {results}=await env.DB.prepare("SELECT video_id,channel_id,title,description,published_at,thumbnail_url,channel_name,video_url FROM watch_videos ORDER BY published_at DESC LIMIT ?").bind(limit).all();
   return Response.json({videos:results||[],lastSync:state?.updated_at||null,filter:"#zyro-client"},{headers:cors({"Cache-Control":"public, max-age=60, s-maxage=120"})});
  }
  return new Response("Not found",{status:404,headers:cors()});
 },
 async scheduled(event,env,ctx) { ctx.waitUntil(syncAll(env)); }
};