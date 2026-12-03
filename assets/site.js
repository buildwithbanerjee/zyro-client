
document.addEventListener('DOMContentLoaded',()=>{
 const menu=document.querySelector('.menu'), mobile=document.querySelector('.mobile-nav');
 if(menu&&mobile){
  const setMenu=(open)=>{mobile.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open));menu.textContent=open?'Close':'Menu';};
  menu.setAttribute('aria-controls','site-mobile-nav');
  mobile.id='site-mobile-nav';
  menu.addEventListener('click',()=>setMenu(!mobile.classList.contains('open')));
  mobile.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>setMenu(false)));
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&mobile.classList.contains('open')){setMenu(false);menu.focus();}});
  document.addEventListener('click',event=>{if(mobile.classList.contains('open')&&!mobile.contains(event.target)&&!menu.contains(event.target))setMenu(false);});
 }
 const normalizePath=value=>value.replace(/\/+$/,'')||'/';
 const path=normalizePath(location.pathname);
 document.querySelectorAll('[data-route]').forEach(a=>{if(normalizePath(a.getAttribute('data-route')||'/')===path)a.setAttribute('aria-current','page')});
 const status=(form,message,error=false)=>{const el=form.querySelector('.form-status');if(el){el.textContent=message;el.classList.toggle('error',error)}};
 const send=async(form,url)=>{const button=form.querySelector('button[type=submit]');button.disabled=true;const old=button.textContent;button.textContent='Sending…';try{const data=Object.fromEntries(new FormData(form).entries());const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const body=await res.json();if(!res.ok)throw new Error(body.error||'Something went wrong. Please try again.');status(form,body.message||'Thanks. Your submission has been saved.');form.reset()}catch(e){status(form,e.message||'Could not submit. Please try again.',true)}finally{button.disabled=false;button.textContent=old}};
 const signup=document.querySelector('#early-access-form');if(signup)signup.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(signup);if(!data.get('consent')){status(signup,'Please confirm the consent checkbox.',true);return}send(signup,'/api/signup')});
 const feedback=document.querySelector('#feedback-form');if(feedback)feedback.addEventListener('submit',e=>{e.preventDefault();send(feedback,'/api/feedback')});
 fetch('/api/announcements').then(r=>r.ok?r.json():null).then(data=>{if(!data||!data.announcement||!data.announcement.active)return;const a=data.announcement;const bar=document.createElement('aside');bar.className='announcement show';const inner=document.createElement('div');inner.className='wrap announcement-in';const label=document.createElement('strong');label.textContent=a.type==='warning'?'Important':'Zyro update';const msg=document.createElement('p');msg.textContent=a.message||'';inner.append(label,msg);if(a.link_url&&a.link_text){const link=document.createElement('a');link.href=a.link_url;link.textContent=a.link_text;link.rel='noopener noreferrer';inner.append(link)}bar.append(inner);const header=document.querySelector('header');if(header)header.insertAdjacentElement('afterend',bar)}).catch(()=>{});
 const track=(type,target='')=>{try{fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type,page:location.pathname,target}),keepalive:true})}catch{}};
 track('page_view');
 document.addEventListener('click',e=>{const link=e.target.closest('a');if(!link)return;const href=link.getAttribute('href')||'';if(link.hasAttribute('data-track-download')||/\.(exe|msi|zip|tar\.gz|AppImage|deb|rpm)(\?|$)/i.test(href)||/download/i.test(href)){track('download_click',href.slice(0,250))}});
});


/* Precision Neo-Futurism: progressive enhancement only. */
document.addEventListener('DOMContentLoaded',()=>{
 const progress=document.createElement('div');progress.className='reading-progress';progress.setAttribute('aria-hidden','true');progress.innerHTML='<span></span>';document.body.prepend(progress);
 const fill=progress.firstElementChild;let ticking=false;
 const updateProgress=()=>{const root=document.documentElement,max=root.scrollHeight-root.clientHeight;fill.style.width=(max>0?Math.min(100,Math.max(0,root.scrollTop/max*100)):0)+'%';ticking=false};
 window.addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateProgress);ticking=true}},{passive:true});window.addEventListener('resize',updateProgress,{passive:true});updateProgress();
 document.body.classList.add('page-enter');
 if('IntersectionObserver'in window&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');reveal.unobserve(entry.target)}}),{threshold:.08});
  document.querySelectorAll('.split,.feature,.panel,.roadmap-item,.community-card,.early-access-in,.home-showcase,.philosophy,.timeline-section,.capability').forEach(el=>{el.classList.add('js-reveal');reveal.observe(el)});
 }
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.addEventListener('click',event=>{const link=event.target.closest('a[href]');if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target||link.hasAttribute('download'))return;const url=new URL(link.href,location.href);if(url.origin!==location.origin||url.pathname===location.pathname||url.hash||/^mailto:|^tel:/.test(link.href))return;document.body.classList.add('page-leave')});
 }
});

/* Search and filter controls for editorial pages. */
document.addEventListener('DOMContentLoaded',()=>{
 const search=document.querySelector('#faq-search');
 if(search){const items=[...document.querySelectorAll('.faq details')],count=document.querySelector('#faq-count'),empty=document.querySelector('#faq-no-results');const run=()=>{const q=search.value.trim().toLowerCase();let visible=0;items.forEach(item=>{const show=!q||item.textContent.toLowerCase().includes(q);item.hidden=!show;if(show)visible++});if(count)count.textContent=visible+' of '+items.length+' questions';if(empty)empty.hidden=visible!==0};search.addEventListener('input',run);run()}
 const filter=document.querySelector('#change-filter');if(filter){const entries=[...document.querySelectorAll('.changelog-entry')],empty=document.querySelector('#changelog-empty');const run=()=>{let n=0;entries.forEach(entry=>{const show=filter.value==='all'||entry.dataset.category===filter.value;entry.hidden=!show;if(show)n++});if(empty)empty.hidden=n!==0};filter.addEventListener('change',run);run()}
});

/* Zyro Assistant: project-only support chat. */
document.addEventListener('DOMContentLoaded',()=>{
 if(document.getElementById('zyro-assistant'))return;
 const API='https://zyro-ai-api.aniketbanerjee12233.workers.dev';
 let visitorId;try{visitorId=localStorage.getItem('zyro-assistant-visitor');if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem('zyro-assistant-visitor',visitorId)}}catch{visitorId=crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)})}
 const history=[];let remaining=10,busy=false;
 const root=document.createElement('div');root.id='zyro-assistant';root.innerHTML=`<button class="za-launch" type="button" aria-label="Open Zyro Assistant" aria-expanded="false"><span class="za-launch-mark">Z</span><span class="za-launch-label">ASK ZYRO</span><span class="za-launch-dot"></span></button><section class="za-panel" aria-label="Zyro Assistant" aria-hidden="true"><header class="za-head"><div class="za-avatar">Z</div><div class="za-head-copy"><strong>Zyro Assistant</strong><span><i></i> PROJECT SUPPORT</span></div><span class="za-quota" aria-live="polite">10 / 10</span><button class="za-close" type="button" aria-label="Close assistant">×</button></header><div class="za-intro"><span class="za-kicker">ZYRO / INTELLIGENCE</span><h2>What do you need<br>to know?</h2><p>Ask about Zyro Client, development, compatibility or troubleshooting. I only discuss the Zyro project.</p><div class="za-suggestions"><button type="button">What is Zyro Client?</button><button type="button">Which platforms are targeted?</button><button type="button">Is a download available?</button></div></div><div class="za-messages" role="log" aria-live="polite" aria-relevant="additions"></div><form class="za-form"><label class="za-sr" for="za-input">Message Zyro Assistant</label><textarea id="za-input" rows="1" maxlength="1200" placeholder="Ask about Zyro…" required></textarea><button type="submit" aria-label="Send message">↑</button></form><div class="za-foot"><span>10 MESSAGES / DAY</span><span>PUBLIC PROJECT KNOWLEDGE ONLY</span></div></section>`;
 document.body.append(root);
 const panel=root.querySelector('.za-panel'),launch=root.querySelector('.za-launch'),close=root.querySelector('.za-close'),form=root.querySelector('.za-form'),input=root.querySelector('textarea'),messages=root.querySelector('.za-messages'),quota=root.querySelector('.za-quota'),intro=root.querySelector('.za-intro');
 const open=()=>{panel.classList.add('is-open');panel.setAttribute('aria-hidden','false');launch.setAttribute('aria-expanded','true');input.focus()};
 const shut=()=>{panel.classList.remove('is-open');panel.setAttribute('aria-hidden','true');launch.setAttribute('aria-expanded','false');launch.focus()};
 launch.addEventListener('click',()=>panel.classList.contains('is-open')?shut():open());close.addEventListener('click',shut);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('is-open'))shut()});
 const add=(role,text)=>{const item=document.createElement('article');item.className='za-message '+role;const label=document.createElement('span');label.className='za-message-label';label.textContent=role==='user'?'YOU':'ZYRO ASSISTANT';const body=document.createElement('p');body.textContent=text;item.append(label,body);messages.append(item);messages.scrollTop=messages.scrollHeight;return item};
 const setQuota=n=>{remaining=Math.max(0,n);quota.textContent=remaining+' / 10';if(remaining===0){input.disabled=true;form.querySelector('button').disabled=true;input.placeholder='Daily message limit reached'}};
 root.querySelectorAll('.za-suggestions button').forEach(b=>b.addEventListener('click',()=>{input.value=b.textContent;form.requestSubmit()}));
 form.addEventListener('submit',async e=>{e.preventDefault();const text=input.value.trim();if(!text||busy||remaining===0)return;busy=true;input.value='';input.disabled=true;form.querySelector('button').disabled=true;intro.classList.add('za-compact');add('user',text);const pending=add('assistant','Thinking through your Zyro question…');pending.classList.add('za-pending');try{const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,visitorId,history})});const data=await response.json();pending.remove();if(!response.ok)throw Object.assign(new Error(data.error||'The assistant could not respond.'),{status:response.status,data});const answer=String(data.answer||'I could not prepare an answer. Please try again.');add('assistant',answer);history.push({role:'user',content:text},{role:'assistant',content:answer});if(history.length>12)history.splice(0,history.length-12);if(Number.isFinite(data.remaining))setQuota(data.remaining)}catch(err){pending.remove();add('assistant',err.data?.error||'Zyro Assistant is temporarily unavailable. Please try again shortly.');if(err.status===429)setQuota(0)}finally{busy=false;input.disabled=remaining===0;form.querySelector('button').disabled=remaining===0;if(remaining>0)input.focus()}});
});

/* Zyro Assistant: project-scoped support chat */
document.addEventListener("DOMContentLoaded",()=>{
 if(document.querySelector(".ai-launcher"))return;
 const launcher=document.createElement("button");launcher.className="ai-launcher";launcher.type="button";launcher.setAttribute("aria-label","Open Zyro Assistant");launcher.setAttribute("aria-expanded","false");launcher.setAttribute("aria-controls","zyro-ai-panel");launcher.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5h16v11H9l-5 3v-14Z"/><path d="M8 10h8M8 13.5h5"/></svg>';
 const panel=document.createElement("section");panel.className="ai-panel";panel.id="zyro-ai-panel";panel.setAttribute("aria-label","Zyro Assistant chat");panel.innerHTML='<div class="ai-head"><div class="ai-mark">Z</div><div class="ai-head-copy"><strong>ZYRO ASSISTANT</strong><small>Project support · AI powered</small></div><button class="ai-close" type="button" aria-label="Close chat">×</button></div><div class="ai-log" role="log" aria-live="polite" aria-relevant="additions"><div class="ai-message assistant">Hey. I’m Zyro Assistant. Ask me about the launcher, its development, platform targets, roadmap, or support. I only discuss Zyro Client.</div></div><form class="ai-compose"><div class="ai-limit"><span class="ai-remaining">10 messages available today</span><span>10 / DAY</span></div><div class="ai-input-row"><textarea class="ai-input" rows="1" maxlength="900" placeholder="Ask about Zyro Client…" aria-label="Message Zyro Assistant" required></textarea><button class="ai-send" type="submit">Send</button></div><small class="ai-disclaimer">Project-only assistant. Avoid sharing passwords, tokens, or private information. Chats are not saved as a conversation history.</small></form>';
 document.body.append(launcher,panel);
 const log=panel.querySelector(".ai-log"),form=panel.querySelector("form"),input=panel.querySelector(".ai-input"),send=panel.querySelector(".ai-send"),remaining=panel.querySelector(".ai-remaining"),close=panel.querySelector(".ai-close");
 const history=[];
 const add=(text,role)=>{const item=document.createElement("div");item.className="ai-message "+role;item.textContent=text;log.append(item);log.scrollTop=log.scrollHeight;return item};
 const setOpen=open=>{panel.classList.toggle("open",open);launcher.setAttribute("aria-expanded",String(open));launcher.setAttribute("aria-label",open?"Close Zyro Assistant":"Open Zyro Assistant");if(open)input.focus()};
 launcher.addEventListener("click",()=>setOpen(!panel.classList.contains("open")));close.addEventListener("click",()=>{setOpen(false);launcher.focus()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel.classList.contains("open")){setOpen(false);launcher.focus()}});
 form.addEventListener("submit",async e=>{
  e.preventDefault();const message=input.value.trim();if(!message||send.disabled)return;
  add(message,"user");history.push({role:"user",content:message});input.value="";send.disabled=true;send.textContent="…";
  const pending=add("Checking the project knowledge base…","assistant");
  try{
   const response=await fetch("/api/assistant",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({message,history:history.slice(-5,-1)})});
   const data=await response.json();pending.remove();
   if(data.answer){add(data.answer,"assistant");history.push({role:"assistant",content:data.answer});if(Number.isInteger(data.remaining))remaining.textContent=data.remaining+" messages remaining today";if(data.remaining===0)send.disabled=true}
   else{add(data.error||"I couldn't complete that request.","assistant");if(data.remaining===0){remaining.textContent="Daily limit reached";send.disabled=true}}
  }catch{pending.remove();add("Connection issue. Your message may not have been counted. Please try again.","assistant")}
  finally{send.textContent="Send";if(!send.disabled)input.focus()}
 });
});
