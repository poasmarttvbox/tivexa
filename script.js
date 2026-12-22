const header=document.getElementById('header');
window.addEventListener('scroll',()=>{if(header)header.classList.toggle('scrolled',window.scrollY>30)});
const toggle=document.querySelector('.menu-toggle'), nav=document.querySelector('.nav');
if(toggle&&nav){toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',open)})}
document.querySelectorAll('.nav a').forEach(a=>a.addEventListener('click',()=>nav&&nav.classList.remove('open')));
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add('visible')}),{threshold:.12});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
document.querySelectorAll('[data-download]').forEach(btn=>btn.addEventListener('click',e=>{
  if(btn.getAttribute('href')==='#'){e.preventDefault(); alert('Link de download ainda não configurado. Edite o atributo href deste botão em downloads.html e coloque o link do seu aplicativo.');}
}));
