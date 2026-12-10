(() => {
  const c=window.RAFFLE_CONFIG||{}; const $=id=>document.getElementById(id);
  $('event').textContent=c.eventTitle||'Event raffle'; $('organizer').textContent=c.organizer||'Event organizers';
  document.title=(c.eventTitle||'Event raffle')+' | Registration';
  try {const url=new URL(c.formUrl);if(url.origin!=='https://docs.google.com'||!/^\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?[^/]+\/viewform\/?$/.test(url.pathname))throw Error('Use the published Google Forms responder URL.');
    $('direct').href=url.href;url.searchParams.set('embedded','true');$('form').src=url.href;$('notReady').classList.add('hidden');$('formArea').classList.remove('hidden');
  } catch(e) {console.info('Configure the published form URL in config.js.');}
  $('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href.split('#')[0]);$('shareStatus').textContent='Link copied.';}catch(e){$('shareStatus').textContent='Copy this address from your browser: '+location.href;}};
})();
