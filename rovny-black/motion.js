const bar=document.querySelector('.bar');
const menu=document.querySelector('#menu');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function show(element,delay=0){
 if(motion.matches)return;
 element.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],
 {duration:460,delay,easing:'cubic-bezier(.2,.72,.24,1)',fill:'backwards'});
}
function closeMenu(){
 bar.classList.remove('open');
 menu.setAttribute('aria-expanded','false');
}
menu.onclick=()=>{
 if(bar.classList.contains('open'))return closeMenu();
 bar.classList.add('open');
 menu.setAttribute('aria-expanded','true');
 show(bar.querySelector('nav'));
};
bar.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
document.addEventListener('pointerdown',e=>{if(!bar.contains(e.target))closeMenu()});
function scrollBar(){bar.classList.toggle('scrolled',scrollY>35)}
window.addEventListener('scroll',scrollBar,{passive:true});
scrollBar();
const serviceData=JSON.parse(document.querySelector('#service-data').textContent);
const cards=document.querySelectorAll('.service');
for(const card of cards){
 card.onclick=()=>{
  if(matchMedia('(max-width:760px)').matches)card.scrollIntoView({block:'nearest',inline:'start'});
  if(card.ariaPressed==='true')return;
  for(const item of cards)item.setAttribute('aria-pressed',String(item===card));
  const [name,description]=serviceData[card.dataset.id];
  document.querySelector('#service-title').textContent=name;
  document.querySelector('#description').textContent=description;
  show(document.querySelector('.service-info>div'));
 };
}
const sample=document.querySelector('.sample');
const choices=sample.querySelectorAll('button');
choices.forEach((button,index)=>button.onclick=()=>{
 sample.classList.toggle('clean',index===1);
 choices.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
});
for(const detail of document.querySelectorAll('.block details')){
 const label=detail.querySelector('summary');
 let transition;
 label.onclick=event=>{
  if(motion.matches)return;
  event.preventDefault();
  const start=detail.offsetHeight;
  const opening=!detail.open || detail.dataset.closing==='yes';
  transition?.cancel();
  detail.dataset.closing=opening?'no':'yes';
  detail.open=true;
  const end=opening?detail.scrollHeight+1:label.offsetHeight+1;
  transition=detail.animate([{height:start+'px'},{height:end+'px'}],{duration:320,easing:'cubic-bezier(.22,.7,.25,1)'});
  transition.onfinish=()=>{detail.open=opening;delete detail.dataset.closing};
 };
}
const observer=new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  show(entry.target);
  observer.unobserve(entry.target);
 }
},{threshold:.08});
document.querySelectorAll('.intro,.gallery,.case,.tips,.request-text,#faq h2').forEach(el=>observer.observe(el));

