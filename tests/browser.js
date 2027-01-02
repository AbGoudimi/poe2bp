window.addEventListener('load',()=>setTimeout(async()=>{
 const $=s=>document.querySelector(s),click=a=>$('[data-act="'+a+'"]').click()
 const test=(x,t)=>{if(!x)throw Error(t)}
 const route=async v=>{location.hash=v;await new Promise(r=>setTimeout(r,60))}
 try{
  test($('#find-tool')&&document.querySelectorAll('.tool-card').length===14,'Hub did not boot')
  test($('.tool-card[href="./temple/"]')&&$('#suite-header a[href="./temple/"]'),'Temple farming route')
  test($('.formation').href.includes('battles/#formation'),'Battle route')
  test(document.documentElement.scrollWidth<=innerWidth,'Directory overflow')
  await route('finder')
  test(document.querySelectorAll('.filter-code').length===6,'Finder presets')
  test(document.documentElement.scrollWidth<=innerWidth,'Finder overflow')
  for(const id of ['tablets','waystones']){
   await route(id)
   if(id==='waystones'){
    test($('#filter-sale0')&&$('#filter-sale1'),'Resale filters')
    click('eight-sample')
    test($('#eight-results').textContent.includes('1 of 2 with eight recognized modifiers'),'Eight-mod check')
    click('eight-clear')
    click('sale-sample')
    test($('#item-result .sell-first'),'Resale takes priority')
   }
   click('batch-sample')
   test($('#item-result').textContent.includes('recognized modifiers'),'Sample evaluation')
   test(document.documentElement.scrollWidth<=innerWidth,'Batch overflow')
   click('batch-clear')
  }
  await route('craft')
  test($('#query')&&$('.affix'),'Crafting did not boot')
  test(document.documentElement.scrollWidth<=innerWidth,'Overflow')
  if(!location.search){
   click('toggle-mechanic')
   const icons=[...document.querySelectorAll('#mechanic-menu img')]
   test(icons.length===8&&new Set(icons.map(i=>i.src)).size===8,'Eight distinct Tablet icons')
   test(icons.every(i=>i.naturalWidth>0),'Missing Tablet art')
   click('mechanic-1')
   test($('#mechanic-toggle img').src.endsWith('/tablets/Abyss.png'),'Selected icon')
   click('toggle-mechanic');click('mechanic-0')
   click('type1');test($('.art.way'),'Waystone')
   click('stage3');test($('#query'),'Search')
   click('type0');click('atlas');$('[name=divine]').click();$('#setup').requestSubmit()
   test($('.next h3').textContent==='Regal Orb','Unlock')
   click('inspect');$('textarea').value+='\nCorrupted';$('#input').requestSubmit()
   test($('.danger'),'Block corrupted')
   click('reset');click('mode1');test($('.next h3').textContent==='Price check first','Resale')
   await route('guide');test($('.entry'),'Strategy')
   await route('ledger');click('new')
   for(const [k,v] of Object.entries({baseCost:5,currencyCost:1,minutes:10,wins:1,losses:0,sales:9,currency:'1 Exalted Orb'}))$('[name='+k+']').value=v
   $('#record').requestSubmit();test($('tbody')&&$('.metrics').textContent.includes('3 ex'),'Save record')
   await route('market')
   for(const [k,v] of Object.entries({base:2,cost:1,price:10,chance:50}))$('[name='+k+']').value=v
   $('#estimate').requestSubmit();test($('#result').textContent.includes('2 ex'),'Resale estimate')
   await route('craft')
  }
  document.body.dataset.result='pass'
 }catch(e){document.body.dataset.result=e.message+' '+e.stack.slice(0,150)}
},500))
