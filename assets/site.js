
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
