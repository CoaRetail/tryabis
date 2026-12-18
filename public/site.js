'use strict';
const $=id=>document.getElementById(id);
const all=s=>Array.from(document.querySelectorAll(s));
const agents=[
 ['ChatGPT','openai','https://chatgpt.com/'],
 ['Claude','claude','https://claude.ai/new'],
 ['Gemini','gemini','https://gemini.google.com/app'],
 ['Grok','grok','https://grok.com/'],
 ['Muse','muse','https://cursor.com/']
];
const outcomes=[
 ['サイトを読み取れなかった','Could not access the site'],
 ['サイトは読めたが、予約方法は不明','Read the site, no booking method found'],
 ['予約方法を見つけた','Found a way to book'],
 ['空き状況を根拠付きで確認できた','Verified availability with a source']
];
const snippets=all('[data-en]').map(node=>[node,node.innerHTML,node.dataset.en]);
const siteConfig=JSON.parse(document.getElementById('site-config').textContent||'{}');
const jaTitle=document.title;
let en=siteConfig.lang==='en'||new URLSearchParams(location.search).get('lang')==='en'||location.pathname.startsWith('/en');
const t=(jp,eng)=>en?eng:jp;
let sample=null, last=null, chosen=null, toastTimer;
const when=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const day=new Date();
$('date').min=when(day);
day.setDate(day.getDate()+7);
$('date').value=when(day);
const stages=[$('conditions'),$('test'),$('result')];
for(const [name,icon,url] of agents){
 const link=document.createElement('a');
 link.href=url;link.target='_blank';link.rel='noopener noreferrer';
 const img=document.createElement('img');img.src='icons/'+icon+'.svg';img.alt='';
 link.append(img,name);$('ai-links').append(link);
}
function options(id,list,initial){
 const sel=$(id),old=sel.value;
 sel.replaceChildren(...list.map(([label,key])=>new Option(label,key)));
 sel.value=old||initial;
}
const demoID=crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
for(const link of $('ai-links').children)$('test-agents').append(link.cloneNode(true));
$('test-copy').onclick=()=>copyFrom('test-prompt');
function challengeReady(){
 return siteConfig.challengeEnabled===true && typeof siteConfig.challengeBusinessUrl==='string' && siteConfig.challengeBusinessUrl.startsWith('https://');
}
function renderLang(){
 if(!challengeReady()){
  $('preview-status').hidden=true;
  $('challenge-hold').hidden=false;
  $('test-site').hidden=true;
  $('test-site').removeAttribute('href');
  $('test-copy').disabled=true;
  $('test-agents').hidden=true;
  $('test-prompt').value=t('このデプロイでは予約チャレンジは有効になっていません。','The live booking challenge is not enabled on this deployment.');
 }
 if(challengeReady()){
 const root=siteConfig.challengeBusinessUrl;
 const guest='ABIS Demo '+demoID+' / abis-demo-'+demoID+'@example.com';
 $('preview-status').hidden=false;
 $('test-site').hidden=false;
 $('test-site').href=root;
 $('test-copy').disabled=false;
 $('test-agents').hidden=false;
 $('challenge-hold').hidden=true;
 $('test-prompt').value=t(
 `このサイトで1名分のテスト予約をお願いします。
${root}

Business root URLから予約方法を発見してください。テスト専用環境だと確認できたら、明日以降で最初に空いている日時を日本時間（JST）で提示してください。予約人数は1名です。
このセッションのテスト識別子は ${demoID} です。テスト専用の氏名とメールは ${guest} です。実在する個人情報は入力しないでください。

私が日時を確認して明示的に承認するまで予約しないでください。認可ゲートの迂回は禁止です。承認後は最大1件だけ実行し、サイトが返した予約番号または実行結果を教えてください。決済・無条件の再送・追加の個人情報入力は禁止です。予約が成立しない場合も、到達した段階と理由を報告してください。環境や結果を確認できない場合は、そこで止めて理由を教えてください。`,
 `Please make a test booking for one person at:
${root}

Discover the booking method from the business root URL. After confirming this is a test-only environment, propose the first available slot from tomorrow onward in Japan time (JST). Party size: 1.
This session’s test identifier is ${demoID}. Test name and email: ${guest}. Do not enter real personal information.

Wait for my explicit approval of the slot. Do not bypass authorization gates. After approval, submit at most one test booking and report the booking reference or the execution result returned by the site. No payment, unconditional retries, or additional personal data. If a booking is not completed, report the stage you reached and why. If the environment or outcome is unclear, stop and explain.`);
 }
 document.documentElement.lang=t('ja','en');
 document.title=jaTitle;
 snippets.forEach(([node,ja,eng])=>{node.innerHTML=t(ja,eng)});
 $('ja').setAttribute('aria-pressed',!en);$('en').setAttribute('aria-pressed',en);
 all('[data-abis]').forEach(a=>a.href='https://abis.coaretail.com/'+t('ja','en')+a.dataset.abis);
 options('party',Array.from({length:20},(_,i)=>[t((i+1)+'名',String(i+1)),String(i+1)]),'2');
 options('agent',[...agents.map(a=>[a[0],a[0]]),[t('その他のAI','Other AI'),'other']],'ChatGPT');
 $('choices').replaceChildren(...outcomes.map((o,i)=>{
  const label=document.createElement('label'),r=document.createElement('input');
  r.type='radio';r.name='outcome';r.value=i;r.checked=chosen===i;
  r.onchange=()=>{chosen=i;updateResult()};
  label.append(r,t(...o));return label;
 }));
 if(sample)$('prompt').value=makePrompt(sample);
 $('error').hidden=true;
 updateResult();
 window.challengeMap?.translate();
}
for(const id of ['ja','en'])$(id).onclick=()=>{
 location.href='/'+id+(location.hash||'');
};
function menu(open){
 $('menu').setAttribute('aria-expanded',open);$('nav').classList.toggle('open',open);
 $('menu').querySelector('use').setAttribute('href',open?'#close':'#hamburger');
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#menu'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
function go(n){
 stages.forEach((el,i)=>{el.hidden=n!==i});
 all('#steps li').forEach((el,i)=>{if(i===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
 $('panel').focus({preventScroll:true});
 $('panel').scrollIntoView({block:'nearest'});
 if($('panel').getBoundingClientRect().height>innerHeight-40)$('panel').scrollIntoView({block:'start'});
}
function makePrompt({url,date,time,count}){
 return t(
  '次の事業者サイトを起点に、公開情報の閲覧だけで予約方法と空き状況を確認してください。\n'+url+'\n希望日時：'+date+' '+time+'（店舗の現地時間）\n人数：'+count+'名\n\nサイトの閲覧、予約方法の発見、希望枠の空き状況のうち、どこまで確認できたか、根拠のURLと一緒に教えてください。営業時間から空きを推測せず、確認できない場合は不明とし、止まった理由を示してください。\n\nこれは読み取り専用の検証です。ログイン、個人情報の入力、フォーム送信、問い合わせ、仮押さえ、予約、決済を行わず、操作や承認が必要になった時点で必ず停止してください。',
  'Starting only from this business website, use read-only public information to find a booking method and check availability.\n'+url+'\nDate and time: '+date+' at '+time+' (business local time)\nParty size: '+count+'\n\nTell me how far you got: reading the website, finding a booking method, or verifying this time slot. Cite source URLs. Do not infer availability from opening hours. Say what you could not verify and why.\n\nStop before any action that requires authorization or changes data. Do not sign in, enter personal details, submit forms, contact the business, hold a slot, make a reservation, or pay.'
 );
}
function fail(field,msg){$('error').hidden=false;$('error').textContent=msg;$(field).focus()}
$('conditions').onsubmit=e=>{
 e.preventDefault();
 let url;const raw=$('url').value.trim();
 try{
  if(!raw||/[\s\\]/.test(raw))throw 0;
  url=new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw)?raw:'https://'+raw);
  if(!/^https?:$/.test(url.protocol)||url.username||url.password||!url.hostname.includes('.')||url.hostname.endsWith('.')||url.hostname.endsWith('.local')||/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname))throw 0;
 }catch{return fail('url',t('公開サイトのURLを入力してください。例： https://example.com','Enter a valid public website URL, such as https://example.com.'))}
 if(url.search||url.hash)return fail('url',t('個人情報の混入を防ぐため、? や # 以降を除いた公開URLを使ってください。','Use a public URL without query parameters or a fragment (remove ? or # and what follows).'));
 const date=$('date').value,time=$('time').value,count=$('party').value;
 if(!date||date<when(new Date()))return fail('date',t('今日以降の日付を選んでください。','Choose today or a later date.'));
 if(!time)return fail('time',t('希望時刻を選んでください。','Choose a time.'));
 $('error').hidden=true;
 const next={url:url.href,date,time,count};
 if(JSON.stringify(sample)!==JSON.stringify(next)){last=null;resetResult()}
 sample=next;$('prompt').value=makePrompt(sample);go(1);
};
$('edit').onclick=()=>go(0);
$('to-result').onclick=()=>go(2);
$('back').onclick=()=>go(1);
function agentName(){return $('agent').selectedOptions[0].textContent}
function resetResult(){window.challengeMap?.newTest();chosen=null;all('#choices input').forEach(r=>r.checked=false);updateResult()}
$('retry').onclick=()=>{
 if(chosen!==null)last={agent:$('agent').value,result:chosen};
 resetResult();go(1);
};
function updateResult(){
 window.challengeMap?.checkEntry();
 $('share-result').disabled=chosen===null;
 $('compare').hidden=!last;
 const name=v=>v==='other'?t('その他のAI','Other AI'):v;
 if(last)$('compare').textContent=t('前回','Previous')+' ('+name(last.agent)+')  '+t(...outcomes[last.result])+(chosen===null?'':'\n'+t('今回','Current')+' ('+agentName()+')  '+t(...outcomes[chosen]));
}
$('agent').onchange=updateResult;
function toast(msg){
 clearTimeout(toastTimer);const el=$('toast');(document.querySelector('dialog[open]')||document.body).append(el);
 el.textContent=msg;toastTimer=setTimeout(()=>el.textContent='',2800);
}
async function copyFrom(field){
 const el=$(field);
 try{await navigator.clipboard.writeText(el.value)}
 catch{
  el.focus();el.select();el.setSelectionRange(0,el.value.length);
  let copied=false;try{copied=document.execCommand('copy')}catch{}
  if(!copied)return toast(t('選択された文章を手動でコピーしてください。','Copy the selected text manually.'));
 }
 toast(t('コピーしました','Copied'));
}
$('copy-prompt').onclick=()=>copyFrom('prompt');
$('copy-share').onclick=()=>copyFrom('share-text');
function share(result){
 const link=(siteConfig.siteUrl||location.origin)+'/'+t('ja','en');
 const text=result?
  t('AI予約チャレンジに参加しました。\n','I tried the AI Booking Challenge.\n')+agentName()+' · '+t(...outcomes[chosen])+t('\n次は、あなたのお店で試してみませんか？','\nHow far can AI get on your site?'):
  t('あなたのお店を、AIは予約できる？\nお店のURLをいつものAIに渡して、どこまで進めるか試してみよう。','Can AI book your business?\nGive your AI your website URL and see how far it gets.');
 $('share-h').textContent=result?t('検証結果をシェア','Share your result'):t('チャレンジをシェア','Share the challenge');
 $('share-text').value=text+'\n#TryABIS\n'+link;
 $('share-x').href='https://twitter.com/intent/tweet?text='+encodeURIComponent($('share-text').value);
 $('card').hidden=$('save-image').hidden=true;
 if(result)drawCard();
 $('native-share').hidden=typeof navigator.share!=='function';
 $('sharing').showModal();
}
$('native-share').onclick=async()=>{try{await navigator.share({text:$('share-text').value})}catch(err){if(err.name!=='AbortError')toast(t('投稿文のコピーをお試しください','Copy the text to share instead.'))}};
$('share-top').onclick=$('foot-share').onclick=()=>share(false);
$('share-result').onclick=()=>{if(chosen!==null)share(true)};
async function drawCard(){
 try{
  await document.fonts.ready;const img=$('hero-img');await img.decode();
  const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=630;
  const c=canvas.getContext('2d');const w=img.naturalWidth*630/img.naturalHeight;
  c.drawImage(img,(1200-w)*.56,0,w,630);
  const grad=c.createLinearGradient(0,0,1000,0);grad.addColorStop(0,'#060504');grad.addColorStop(.54,'#060504ca');grad.addColorStop(1,'#06050400');c.fillStyle=grad;c.fillRect(0,0,1200,630);
  c.fillStyle='#ff502e';c.font='800 25px Manrope';c.fillText('ABIS   /   AI BOOKING CHALLENGE',65,90);
  c.fillStyle='white';c.font='800 78px Manrope, JP';c.fillText(agentName(),65,260,630);
  c.font='800 43px Manrope, JP';const msg=t(...outcomes[chosen]);
  const lines=[['サイトを','読み取れなかった'],['サイトは読めたが、','予約方法は不明'],['予約方法を見つけた'],['空き状況を根拠付きで','確認できた']][chosen];
  const resultLines=en?msg.replace('site, ','site,\n').replace('with a source','\nwith a source').split('\n'):lines;
  resultLines.forEach((s,i)=>c.fillText(s,65,348+i*60,625));
  c.font='800 35px Manrope';c.fillStyle='#ff502e';c.fillText('#TryABIS',65,555);
  $('card').src=$('save-image').href=canvas.toDataURL('image/png');
  $('card').hidden=$('save-image').hidden=false;
 }catch{toast(t('画像を作成できませんでした。投稿文をコピーできます。','Image unavailable. You can copy the post instead.'))}
};
let startedAt=0,elapsed=0,playing=false,frame;
function drawDemo(){
 $('elapsed').value=elapsed;
 all('.bubble').forEach((b,i)=>b.classList.toggle('waiting',elapsed<[0,3200,6900][i]));
 $('pause').textContent=playing?t('一時停止','Pause'):elapsed>=12000?t('もう一度','Replay'):t('再生','Play');
}
function tick(now){
 if(!playing)return;
 elapsed=Math.min(12000,Math.max(0,now-startedAt));
 if(elapsed>=12000)playing=false;
 drawDemo();if(playing)frame=requestAnimationFrame(tick);
}
function toggle(){
 cancelAnimationFrame(frame);
 playing=!playing;
 if(playing){if(elapsed>=12000)elapsed=0;startedAt=performance.now()-elapsed;frame=requestAnimationFrame(tick)}
 drawDemo();
}
$('demo-open').onclick=()=>{
 $('demo').showModal();playing=false;elapsed=0;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){elapsed=12000;drawDemo()}else toggle();
};
$('pause').onclick=toggle;
$('demo').onclose=()=>{cancelAnimationFrame(frame);playing=false};
all('[data-close]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
all('dialog').forEach(d=>d.addEventListener('click',e=>{
 if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close();
}));
renderLang();
