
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
 const API='https://zyro-ai-api-preview.aniketbanerjee12233.workers.dev';
 let visitorId;try{visitorId=localStorage.getItem('zyro-assistant-visitor');if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem('zyro-assistant-visitor',visitorId)}}catch{visitorId=crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16)})}
 const history=[];const quotaDay=new Date().toISOString().slice(0,10);let remaining=10;try{const saved=JSON.parse(localStorage.getItem('zyro-assistant-quota')||'null');if(saved&&saved.day===quotaDay&&Number.isInteger(saved.remaining))remaining=Math.max(0,Math.min(10,saved.remaining))}catch{}let busy=false;
 const root=document.createElement('div');root.id='zyro-assistant';root.innerHTML=`<button class="za-launch" type="button" aria-label="Open Zyro Assistant" aria-expanded="false"><span class="za-launch-mark">Z</span><span class="za-launch-label">ASK ZYRO</span><span class="za-launch-dot"></span></button><section class="za-panel" aria-label="Zyro Assistant" aria-hidden="true"><header class="za-head"><div class="za-avatar">Z</div><div class="za-head-copy"><strong>Zyro Assistant</strong><span><i></i> PROJECT SUPPORT</span></div><span class="za-quota" aria-live="polite">10 / 10</span><button class="za-close" type="button" aria-label="Close assistant">×</button></header><div class="za-intro"><span class="za-kicker">ZYRO / INTELLIGENCE</span><h2>What do you need<br>to know?</h2><p>Ask about Zyro Client, launcher setup, Minecraft compatibility, downloads, development, or troubleshooting. I can also explain related concepts when they help you use Zyro.</p><div class="za-suggestions"><button type="button">What is Zyro Client?</button><button type="button">Which platforms are targeted?</button><button type="button">Is a download available?</button></div></div><div class="za-messages" role="log" aria-live="polite" aria-relevant="additions"></div><form class="za-form"><label class="za-sr" for="za-input">Message Zyro Assistant</label><textarea id="za-input" rows="1" maxlength="1200" placeholder="Ask about Zyro…" required></textarea><button type="submit" aria-label="Send message">↑</button></form><div class="za-foot"><span>10 MESSAGES / DAY</span><span>PUBLIC INFO / NO PRIVATE DATA</span></div></section>`;
 document.body.append(root);
 const panel=root.querySelector('.za-panel'),launch=root.querySelector('.za-launch'),close=root.querySelector('.za-close'),form=root.querySelector('.za-form'),input=root.querySelector('textarea'),messages=root.querySelector('.za-messages'),quota=root.querySelector('.za-quota'),intro=root.querySelector('.za-intro');
 const open=()=>{panel.classList.add('is-open');panel.setAttribute('aria-hidden','false');launch.setAttribute('aria-expanded','true');input.focus()};
 const shut=()=>{panel.classList.remove('is-open');panel.setAttribute('aria-hidden','true');launch.setAttribute('aria-expanded','false');launch.focus()};
 launch.addEventListener('click',()=>panel.classList.contains('is-open')?shut():open());close.addEventListener('click',shut);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('is-open'))shut()});
 const add=(role,text)=>{const item=document.createElement('article');item.className='za-message '+role;const label=document.createElement('span');label.className='za-message-label';label.textContent=role==='user'?'YOU':'ZYRO ASSISTANT';const body=document.createElement('p');body.textContent=text;item.append(label,body);messages.append(item);messages.scrollTop=messages.scrollHeight;return item};
 const setQuota=n=>{remaining=Math.max(0,Math.min(10,n));try{localStorage.setItem('zyro-assistant-quota',JSON.stringify({day:quotaDay,remaining}))}catch{}quota.textContent=remaining+' / 10';if(remaining===0){input.disabled=true;form.querySelector('button').disabled=true;input.placeholder='Daily message limit reached'}};
 setQuota(remaining);
 fetch(API+'?visitorId='+encodeURIComponent(visitorId)).then(r=>r.ok?r.json():null).then(d=>{if(d&&Number.isFinite(d.remaining))setQuota(d.remaining)}).catch(()=>{});
 root.querySelectorAll('.za-suggestions button').forEach(b=>b.addEventListener('click',()=>{input.value=b.textContent;form.requestSubmit()}));
 form.addEventListener('submit',async e=>{e.preventDefault();const text=input.value.trim();if(!text||busy||remaining===0)return;busy=true;input.value='';input.disabled=true;form.querySelector('button').disabled=true;intro.classList.add('za-compact');add('user',text);const pending=add('assistant','Thinking through your Zyro question…');pending.classList.add('za-pending');const thinking=document.createElement('sakuga-agent-status');thinking.setAttribute('state','thinking');const thinkingLabel=document.createElement('span');thinkingLabel.textContent='Checking the current Zyro information…';pending.querySelector('p')?.replaceWith(thinking,thinkingLabel);try{const response=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,visitorId,history})});const data=await response.json();pending.remove();if(!response.ok)throw Object.assign(new Error(data.error||'The assistant could not respond.'),{status:response.status,data});const answer=String(data.answer||'I could not prepare an answer. Please try again.');add('assistant',answer);history.push({role:'user',content:text},{role:'assistant',content:answer});if(history.length>12)history.splice(0,history.length-12);if(Number.isFinite(data.remaining))setQuota(data.remaining)}catch(err){pending.remove();add('assistant',err.data?.error||'Zyro Assistant is temporarily unavailable. Please try again shortly.');if(err.status===429)setQuota(0)}finally{busy=false;input.disabled=remaining===0;form.querySelector('button').disabled=remaining===0;if(remaining>0)input.focus()}});
});

/* Zyro Dock: application-style global navigation */
document.addEventListener('DOMContentLoaded',()=>{
 if(document.getElementById('zyro-dock'))return;
 const groups=[
  {name:'DISCOVER',items:[['Home','/','home'],['Features','/features/','layers'],['About','/about/','info']]},
  {name:'DEVELOPMENT',items:[['Roadmap','/roadmap/','route'],['Changelog','/changelog/','history'],['Project status','/status/','activity']]},
  {name:'RESOURCES',items:[['Downloads','/downloads/','download'],['Requirements','/requirements/','monitor'],['Platforms','/platforms/','panels-top-left'],['Architecture','/architecture/','network'],['Security','/security/','shield-check']]},
  {name:'CONNECT',items:[['Community','/community/','users'],['FAQ','/faq/','circle-help'],['Media kit','/media/','image'],['Privacy','/privacy/','lock'],['Terms','/terms/','file-text']]}
 ];
 const icons={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',layers:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',route:'<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h2a4 4 0 0 0 4-4V9a4 4 0 0 1 4-4"/>',history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5m4-1v5l4 2"/>',activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5m-5 5V3"/>',monitor:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>', 'panels-top-left':'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',network:'<rect x="9" y="3" width="6" height="6" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 9v4M6 16v-3h12v3"/>', 'shield-check':'<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>','circle-help':'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.2 1.1-1.9 1.4-1.9 3.3m0 3h.01"/>',image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/>','file-text':'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/>'
 };
 const svg=(key)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(icons[key]||icons.home)+'</svg>';
 const root=document.createElement('aside');root.id='zyro-dock';root.innerHTML='<button class="zd-trigger" type="button" aria-expanded="false" aria-controls="zd-panel" aria-label="Open Zyro navigation"><span class="zd-z">Z</span><span class="zd-trigger-copy">NAVIGATE</span><span class="zd-trigger-arrow">⌑</span></button><section class="zd-panel" id="zd-panel" aria-label="Zyro site navigation" aria-hidden="true"><header class="zd-head"><div><span class="zd-overline">ZYRO / SYSTEM</span><strong>Navigation</strong></div><button class="zd-close" type="button" aria-label="Close navigation">×</button></header><div class="zd-links">'+groups.map(g=>'<div class="zd-group"><span class="zd-group-title">'+g.name+'</span>'+g.items.map(([label,url,key])=>'<a class="zd-link" href="'+url+'" data-path="'+url+'">'+svg(key)+'<span>'+label+'</span><span class="zd-link-arrow">↗</span></a>').join('')+'</div>').join('')+'</div><footer class="zd-footer"><span><i></i> ZYRO CLIENT</span><span>BUILT FOR SPEED</span></footer></section>';
 document.documentElement.append(root);
 const trigger=root.querySelector('.zd-trigger'),panel=root.querySelector('.zd-panel'),close=root.querySelector('.zd-close');
 const current=location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')||'/';
 root.querySelectorAll('.zd-link').forEach(a=>{const path=a.dataset.path.replace(/\/$/,'')||'/';if(path===current){a.classList.add('is-current');a.setAttribute('aria-current','page')}});
 const setOpen=value=>{root.classList.toggle('is-open',value);panel.setAttribute('aria-hidden',String(!value));trigger.setAttribute('aria-expanded',String(value));trigger.setAttribute('aria-label',value?'Close Zyro navigation':'Open Zyro navigation');if(value)close.focus();else trigger.focus()};
 trigger.addEventListener('click',()=>setOpen(!root.classList.contains('is-open')));close.addEventListener('click',()=>setOpen(false));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('is-open'))setOpen(false)});
 document.addEventListener('pointerdown',e=>{if(root.classList.contains('is-open')&&!root.contains(e.target))setOpen(false)});
});
