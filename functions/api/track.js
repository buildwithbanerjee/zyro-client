const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
const DOWNLOAD_PLATFORMS=new Set(['windows','appimage','deb','arch']);
export async function onRequestPost({request,env}){
  try{
    if(Number(request.headers.get('content-length')||0)>2000)return json({error:'Request is too large.'},413);
    const data=await request.json();
    const type=String(data.type||'');
    const page=String(data.page||'/');
    if(!page.startsWith('/')||page.length>180)return json({error:'Invalid page.'},400);
    if(type==='page_view'){
      await env.DB.prepare('INSERT INTO analytics_events (event_type,page_path,target) VALUES (?,?,?)').bind('page_view',page,null).run();
      return json({ok:true});
    }
    if(type==='download_click'){
      const target=String(data.target||'');
      if(!DOWNLOAD_PLATFORMS.has(target))return json({error:'Invalid download target.'},400);
      await env.DB.prepare('INSERT INTO analytics_events (event_type,page_path,target) VALUES (?,?,?)').bind('download_click',page,target).run();
      return json({ok:true});
    }
    return json({error:'Unsupported event.'},400);
  }catch{return json({error:'Could not record event.'},500)}
}
