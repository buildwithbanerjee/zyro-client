
document.addEventListener('DOMContentLoaded',()=>{
 const menu=document.querySelector('.menu'), mobile=document.querySelector('.mobile-nav');
 if(menu&&mobile){menu.addEventListener('click',()=>{const open=mobile.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});}
 const path=location.pathname.replace(/\/+$/,'')||'/';
 document.querySelectorAll('[data-route]').forEach(a=>{if(a.getAttribute('data-route')===path)a.setAttribute('aria-current','page')});
});
