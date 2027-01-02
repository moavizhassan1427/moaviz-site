// Copy buttons on /guides/ai-photo-lighting
document.querySelectorAll('.lt-c').forEach(function(b){
  if(!navigator.clipboard)return;b.hidden=false;var h=b.innerHTML,t;
  b.addEventListener('click',function(){
    navigator.clipboard.writeText(b.parentNode.querySelector('.lt-p').innerHTML.replace(/<br>/g,'\n').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&')).then(function(){b.textContent='Copied'},function(){var d=b.parentNode.querySelector('details');if(d)d.open=true;b.textContent='Select the text above'});
    clearTimeout(t);t=setTimeout(function(){b.innerHTML=h},1800);
  });
});
