const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff",...headers}});
const hash=async value=>{const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("")};
const scopeTerms=["zyro","launcher","minecraft","rust","native ui","windows","linux","roadmap","release","download","benchmark","tester","early access","beta","pricing","open source","feature","platform","requirement","bug","crash","install","account","discord","client","project","performance","startup","ram","cpu","privacy","security","changelog","build","compatibility","architecture","support","feedback"];
export async function onRequestPost({request,env}){
 try{
  if(!env.AI_BACKEND)return json({error:"Zyro Assistant is being configured. Please try again later."},503);
  const origin=request.headers.get("Origin");
  if(origin&&new URL(origin).origin!==new URL(request.url).origin)return json({error:"Invalid origin."},403);
  const data=await request.json();
  const message=typeof data.message==="string"?data.message.trim():"";
  if(!message||message.length>900)return json({error:"Please enter a message under 900 characters."},400);
  const history=Array.isArray(data.history)?data.history.slice(-5).filter(x=>(x.role==="user"||x.role==="assistant")&&typeof x.content==="string").map(x=>({role:x.role,content:x.content.slice(0,700)})):[];
  const contextText=[...history.map(x=>x.content),message].join(" ").toLowerCase();
  const directRelevant=scopeTerms.some(term=>message.toLowerCase().includes(term));
  const contextualFollowUp=/^(why|how|when|where|what about|and|but|does it|can it|is it|will it|that|this|it|they)\\b/i.test(message)&&history.some(x=>scopeTerms.some(term=>x.content.toLowerCase().includes(term)));
  const ip=request.headers.get("CF-Connecting-IP")||"unknown";
  const burstKey="zyro-ai-burst:"+await hash(ip);
  try{const recent=await env.RATE_LIMITS.get(burstKey);if(recent&&Number(recent)>=8)return json({error:"You're sending messages too quickly. Please wait a minute."},429);await env.RATE_LIMITS.put(burstKey,String(Number(recent||0)+1),{expirationTtl:60})}catch{}
  const cookie=request.headers.get("Cookie")||"";
  const match=cookie.match(/(?:^|; )zyro_vid=([a-f0-9-]{36})(?:;|$)/);
  const visitor=match?match[1]:crypto.randomUUID();
  const visitorHash=await hash(ip+":"+visitor);
  const day=new Date().toISOString().slice(0,10);
  const quota=await env.DB.prepare("INSERT INTO zyro_ai_usage (visitor_hash, usage_date, message_count) VALUES (?, ?, 1) ON CONFLICT(visitor_hash, usage_date) DO UPDATE SET message_count = message_count + 1 WHERE message_count < 10 RETURNING message_count").bind(visitorHash,day).first();
  if(!quota)return json({error:"You've reached today's 10-message limit. Your allowance resets at midnight UTC.",remaining:0,reset:"midnight UTC"},429,{"set-cookie":"zyro_vid="+visitor+"; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax"});
  if(!directRelevant&&!contextualFollowUp)return json({error:"I can only help with Zyro Client and directly related project questions. Ask me about the launcher, its development, platforms, roadmap, or support.",remaining:10-quota.message_count,scope:false},200,{"set-cookie":"zyro_vid="+visitor+"; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax"});
  const upstream=await env.AI_BACKEND.fetch("https://zyro-ai.internal/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({messages:[...history,{role:"user",content:message}]})});
  if(!upstream.ok){await env.DB.prepare("UPDATE zyro_ai_usage SET message_count=MAX(0,message_count-1) WHERE visitor_hash=? AND usage_date=?").bind(visitorHash,day).run();return json({error:"Zyro Assistant is temporarily unavailable. Your message wasn't counted. Please try again."},503)}
  const result=await upstream.json();
  if(!result.answer){await env.DB.prepare("UPDATE zyro_ai_usage SET message_count=MAX(0,message_count-1) WHERE visitor_hash=? AND usage_date=?").bind(visitorHash,day).run();return json({error:result.error||"No answer was returned. Please try again."},503)}
  return json({answer:result.answer,remaining:10-quota.message_count,scope:true},200,{"set-cookie":"zyro_vid="+visitor+"; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax"});
 }catch(e){return json({error:"Zyro Assistant is temporarily unavailable. Please try again shortly."},503)}
}