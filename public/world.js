'use strict';
(() => {
  const places=JSON.parse($('places').textContent);
  const keys=Object.keys(places);
  const endpoint='/api/participation';
  // The visual sample never enters the live data path.
  const illustration={JP:37,US:25,GB:16,BR:13,AU:9,SG:8,IN:7,ZA:6,KR:5,DE:4,MX:3,CA:3,FR:2,AE:1,KE:1};
  let names,fmt,asOf,data=null,fresh=false,example=new URLSearchParams(location.search).get('map')==='sample',picked='',busy=false,visible=false;
  let key='',timeout,requestNo=0;
  let ticket;
  const name=code=>names.of(code)||code;
  const count=n=>fmt.format(n)+t('件',n===1?' entry':' entries');

  function translate(){
    const lang=t('ja','en');
    names=new Intl.DisplayNames([lang],{type:'region'});
    fmt=new Intl.NumberFormat(lang);
    const collator=new Intl.Collator(lang);
    const sorted=keys.slice().sort((a,b)=>collator.compare(name(a),name(b)));
    const priority=en?['US','GB','CA','AU','JP']:['JP'];
    const list=[['— '+t('国・地域を選択','Select your region')+' —',''],
      ...priority.map(c=>[name(c),c]),
      ...sorted.filter(c=>!priority.includes(c)).map(c=>[name(c),c])];
    options('entry-region',list,'');
    key='';checkEntry();render();
  }
  function render(){
    const d=example?illustration:data;
    const entries=Object.entries(d||{}).sort(([a,x],[b,y])=>y-x||a.localeCompare(b));
    const state=example?'sample':fresh?'live':busy&&!data?'loading':'offline';
    $('world').dataset.state=state;
    $('map-state').textContent=example?t('表示例','SAMPLE'):fresh?'LIVE':state==='loading'?t('取得中','Loading'):t('更新停止','Offline');
    $('asof').textContent=example?t('架空のデータ','Simulated data'):
      asOf?t('更新 ','')+new Date(asOf).toLocaleTimeString(t('ja-JP','en-GB'),{hour12:false}):'';
    $('example').textContent=example?t('実際の集計に戻る','View live counts'):t('表示例を見る','View sample');
    $('example').setAttribute('aria-pressed',String(example));
    $('sync-now').hidden=example;
    $('sync-now').disabled=busy;
    $('legend-label').textContent=example?t('表示例 · 集計対象外','Sample only · Excluded from live totals'):t('参加のあった国・地域','Participating countries and regions');
    $('entries').textContent=d?fmt.format(entries.reduce((sum,row)=>sum+row[1],0)):'—';
    $('regions').textContent=d?fmt.format(entries.length):'—';
    $('region-rank').hidden=!entries.length;
    $('empty-map').hidden=entries.length>0;
    $('empty-map').textContent=d?t('まだ参加の報告はありません。あなたの国・地域に、最初の光を灯してみませんか？','No entries yet. Be the first to light up your region.'):
      busy?t('参加状況を取得中…','Loading entries…'):t('集計を取得できませんでした。更新ボタンで再試行できます。','Could not load the totals. Try refreshing.');
    const next=JSON.stringify([en,example,entries]);
    if(next===key)return;
    key=next;
    const focusCode=document.activeElement?.dataset?.region;
    const scroll=$('region-list').scrollTop;
    $('beacons').replaceChildren();
    $('region-list').replaceChildren();
    const top=entries[0]?.[1]||1;
    for(const [code,n] of entries){
      const [x,y]=places[code];
      const pin=document.createElement('button');
      pin.type='button';pin.className='beacon';pin.tabIndex=-1;pin.dataset.place=code;
      pin.setAttribute('aria-label',name(code)+' · '+count(n));
      pin.style.left=x/12+'%';pin.style.top=y/5.65+'%';
      pin.style.setProperty('--mag',.8+.65*Math.sqrt(n/top));
      pin.style.setProperty('--delay',-(x%17)/7+'s');
      const item=document.createElement('button');item.className='country';item.dataset.region=code;
      const text=document.createElement('span');text.textContent=name(code);
      const num=document.createElement('b');num.textContent=fmt.format(n);
      const bar=document.createElement('div');bar.style.setProperty('--pct',100*n/top+'%');bar.className='bar';
      item.append(text,num,bar);
      pin.onclick=()=>{picked=code;spot(code);item.scrollIntoView({block:'nearest',behavior:'instant'})};
      item.onclick=()=>{picked=code;spot(code)};
      for(const target of [pin,item]){
        target.onpointerenter=e=>{if(e.pointerType==='mouse')spot(code)};
        target.onpointerleave=()=>spot(picked);
        target.onfocus=()=>spot(code);
      }
      $('beacons').append(pin);$('region-list').append(item);
    }
    $('region-list').scrollTop=scroll;
    if(focusCode)$('region-list').querySelector('[data-region="'+focusCode+'"]')?.focus({preventScroll:true});
    if(!d?.[picked])picked=entries[0]?.[0]||'';
    spot(picked);
  }
  function spot(code){
    const dataSet=example?illustration:data;
    const label=$('map-label');
    label.hidden=!dataSet?.[code];
    if(label.hidden)return;
    const [x,y]=places[code];
    label.textContent=name(code)+'  ·  '+count(dataSet[code]);
    label.style.setProperty('--x',x/12+'%');
    label.style.top=y/5.65+'%';
    label.classList.toggle('below',y<108);
    all('.beacon').forEach(pin=>pin.classList.toggle('lit',pin.dataset.place===code));
    all('.country').forEach(row=>{
      row.classList.toggle('lit',row.dataset.region===code);
      row.setAttribute('aria-pressed',String(row.dataset.region===picked));
    });
  }
  function snapshot(json){
    if(!Number.isFinite(json?.asOf)||typeof json.counts!=='object'||!json.counts ||
      !Object.entries(json.counts).every(([c,n])=>Object.hasOwn(places,c)&&Number.isSafeInteger(n)&&n>0))throw Error();
    data=json.counts;asOf=json.asOf;fresh=true;
  }
  function schedule(){
    clearTimeout(timeout);
    if(visible&&!document.hidden&&!example)timeout=setTimeout(sync,10000);
  }
  async function sync(){
    if(example||busy||ticket?.sending)return;
    const seq=++requestNo;
    busy=true;render();
    try{
      const r=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(8500)});
      if(!r.ok)throw Error();
      const json=await r.json();
      if(seq===requestNo)snapshot(json);
    }catch{if(seq===requestNo)fresh=false}
    finally{busy=false;render();schedule()}
  }
  function updateLink(isSample){
    const link=new URL(location.href);
    if(isSample)link.searchParams.set('map','sample');
    else link.searchParams.delete('map');
    history.replaceState(null,'',link);
  }
  function mode(isSample){
    updateLink(isSample);
    example=isSample;picked='';key='';
    $('region-list').scrollTop=0;
    if(!example)sync();
    render();schedule();
  }
  $('example').onclick=()=>mode(!example);
  $('sync-now').onclick=sync;
  document.addEventListener('visibilitychange',()=>{
    if(visible&&!document.hidden)sync();schedule();
  });
  function newTest(){
    ticket={id:null,region:'',sending:false,done:false,error:false,counted:false};
    checkEntry();
  }
  function checkEntry(){
    const region=$('entry-region').value;
    $('entry-actions').hidden=ticket.done;
    $('entry-region').disabled=ticket.sending || ticket.error;
    $('submit-entry').textContent=ticket.sending?t('送信中…','Adding…'):ticket.error?t('再送する','Retry'):t('地図に追加','Add to map');
    $('submit-entry').disabled=chosen===null||!region||ticket.sending||ticket.done;
    $('entry-notice').textContent=ticket.done?
      t(name(ticket.region)+'の集計に1件追加しました。','One entry added for '+name(ticket.region)+'.'):
      ticket.error?t('送信の確認ができません。再送しても重複しません。','No confirmation received. You can safely retry.'):'';
    $('view-entry').hidden=!ticket.done;
  }
  $('entry-region').onchange=checkEntry;
  $('view-entry').onclick=()=>{
    if(example)mode(false);
    picked=ticket.region;spot(picked);
  };
  $('submit-entry').onclick=async()=>{
    if($('submit-entry').disabled)return;
    const active=ticket;
    active.sending=true;active.region=$('entry-region').value;
    const seq=++requestNo;
    checkEntry();
    try{
      active.id??=(typeof crypto.randomUUID==='function')
        ?crypto.randomUUID()
        :(function(){
          const b=crypto.getRandomValues(new Uint8Array(16));
          b[6]=b[6]&15|64;b[8]=b[8]&63|128;
          const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('');
          return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
        })();
      const response=await fetch(endpoint,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({country:active.region,id:active.id}),signal:AbortSignal.timeout(10000)
      });
      if(!response.ok)throw Error();
      const json=await response.json();
      snapshot(json);
      if(seq===requestNo){
        if(example)updateLink(false);
        example=false;picked=active.region;key='';
        render();
      }
      active.done=true;active.error=false;
      if(!active.counted){
        active.counted=true;
        window.tryabisGa?.event('challenge_complete',{cta_location:'world_map'});
      }
    }catch{active.error=true}
    finally{
      active.sending=false;
      checkEntry();schedule();
    }
  };
  newTest();busy=true;translate();busy=false;
  window.challengeMap={newTest,checkEntry,translate};
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    if(visible&&!document.hidden)sync();schedule();
  },{rootMargin:'0px'}).observe($('world'));
})();
