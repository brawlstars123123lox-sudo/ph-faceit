(function(){
'use strict';
if(window.__phDesktopBrand)return;window.__phDesktopBrand=1;
var n=0;
function svg(){
  var i='phg'+(++n);
  return '<svg viewBox="0 0 720 720" xmlns="http://www.w3.org/2000/svg" aria-label="PH">'+
  '<defs><linearGradient id="'+i+'" gradientUnits="userSpaceOnUse" x1="110" y1="228" x2="620" y2="500">'+
  '<stop offset="0" stop-color="#fff"/><stop offset=".16" stop-color="#f4f8fc"/><stop offset=".34" stop-color="#ccd6e0"/>'+
  '<stop offset=".46" stop-color="#fff"/><stop offset=".58" stop-color="#a9b5c2"/><stop offset=".74" stop-color="#798593"/>'+
  '<stop offset=".88" stop-color="#9fabb8"/><stop offset="1" stop-color="#e3e9ef"/></linearGradient></defs>'+
  '<g fill="url(#'+i+')">'+
  '<path fill-rule="evenodd" d="M64 274L350 260L402 292L392 340L344 376L254 384L224 424L104 452L176 336L126 316Z M246 296L330 292L352 312L340 338L300 352L250 356L268 320Z"/>'+
  '<path d="M444 234L482 250L410 424L356 498L372 410L340 398L404 262Z"/>'+
  '<path d="M592 234L630 250L566 404L512 448L540 356L562 300Z"/>'+
  '<path d="M396 310L668 316L616 344L392 346Z"/></g></svg>';
}
var SEL='.logo-mark,.lmark,.ac-mark,.gate-mark,.tmark,.il-mark,.ph-mark,.brand-mark,.mark,.crate-mark';
function mark(el){
  if(!el||el.dataset.phlogo)return;
  el.dataset.phlogo='1';el.innerHTML=svg();el.classList.add('ph-mark');
}
function paint(){
  try{
    document.querySelectorAll(SEL).forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.width>=12&&r.width<=140&&r.height>=12&&r.height<=140)mark(el);
    });
    document.querySelectorAll('div,span,b,i').forEach(function(el){
      if(el.dataset.phlogo||el.childElementCount)return;
      if((el.textContent||'').trim()!=='PH')return;
      var r=el.getBoundingClientRect();
      if(r.width>=14&&r.width<=110&&r.height>=14&&r.height<=110)mark(el);
    });
  }catch(e){}
}
function favicon(){
  try{
    var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><rect width="1024" height="1024" rx="220" fill="#05070a"/>'+
    '<g transform="translate(512 512) scale(1.2) translate(-366 -366)" fill="#e9eff6">'+
    '<path fill-rule="evenodd" d="M64 274L350 260L402 292L392 340L344 376L254 384L224 424L104 452L176 336L126 316Z M246 296L330 292L352 312L340 338L300 352L250 356L268 320Z"/>'+
    '<path d="M444 234L482 250L410 424L356 498L372 410L340 398L404 262Z"/><path d="M592 234L630 250L566 404L512 448L540 356L562 300Z"/>'+
    '<path d="M396 310L668 316L616 344L392 346Z"/></g></svg>';
    var l=document.querySelector('link[rel="icon"]')||document.createElement('link');
    l.rel='icon';l.type='image/svg+xml';l.href='data:image/svg+xml,'+encodeURIComponent(s);
    document.head.appendChild(l);
  }catch(e){}
}
var p=(window.PHDesktop&&window.PHDesktop.platform)||'';
document.body.classList.add('ph-desktop');
if(p==='win32')document.body.classList.add('ph-win');
if(p==='darwin')document.body.classList.add('ph-mac');
favicon();paint();
var q=false;
new MutationObserver(function(){
  if(q)return;q=true;
  requestAnimationFrame(function(){q=false;paint();});
}).observe(document.body,{childList:true,subtree:true});
setInterval(paint,1500);
})();
