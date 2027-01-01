'use strict';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const iso=d=>d.toISOString().slice(0,10);
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
const shift=(d,n)=>iso(new Date(Date.parse(d)+n*86400000));
const monday=d=>shift(d,-((new Date(d).getUTCDay()+6)%7)),week=monday(today);
const dow=d=>'일월화수목금토'[new Date(d).getUTCDay()];
const short=d=>d.slice(5).replace('-','.')+' ('+dow(d)+')';
const storageKey='gmp-speaking-1';
let db={},ephemeral=false;
try{db=JSON.parse(localStorage.getItem(storageKey)||'{}')}catch{ephemeral=true}
const toast=t=>{$('#status').textContent=t;clearTimeout(toast.t);toast.t=setTimeout(()=>$('#status').textContent='',4200)};
function save(){try{localStorage.setItem(storageKey,JSON.stringify(db))}catch{ephemeral=true;toast('기록을 저장하지 못했어요. 기록 관리에서 파일을 내보내세요.')}}
for(const k of ['sessions','schedule','daily','plans','goals','entries','checks','clips','notes','reviewed'])db[k]??={};
db.start??=week;
const wd=Math.floor((Date.parse(week)-Date.parse(db.start))/604800000)+1;
const pool=songs.flatMap(s=>s.items.map(([ko,en],i)=>({id:s.id+'_'+i,s,i,ko,en})));
const byId=Object.fromEntries(pool.map(x=>[x.id,x]));
const params=new URLSearchParams(location.search);
let song=songs.find(s=>s.id===params.get('song'))||songs.find(s=>s.id===db.daily[today]?.song)||songs[0];
const work=()=>db.sessions[today+song.id]??={i:['2026-12-21','2026-12-22','2026-12-23'].includes(song.date)?1:['2026-12-31','2026-12-30','2026-12-29','2026-12-28','2026-12-24','2026-12-16','2026-12-18'].includes(song.date)?2:0,mine:['','',''],said:[],learned:false};
const focus=()=>byId[song.id+'_'+work().i];
const steps=[['review','오늘 복습',5],['mine','내 문장',5],['expand','표현 확장',5],['sound','쉐도잉',5],['chat','질문과 대답',5],['repeat','재말하기',10],['week','이번 주',5],['report','성장 기록',2]];
const routes=steps.map(a=>a[0]);
const route=()=>routes.includes(location.hash.slice(1))?location.hash.slice(1):'review';
let tab=route(),left=300,running=0,ticking=0,tickNo=0,shown=false,challenge=0,scene=({'2026-12-16':6,'2026-12-17':7,'2026-12-18':8,'2026-12-21':9,'2026-12-22':10,'2026-12-23':11,'2026-12-24':12,'2026-12-25':13,'2026-12-28':14,'2026-12-29':15,'2026-12-30':16,'2026-12-31':17,'2027-01-01':18})[song.date]||0,round=0,turn=0,bridge=0,variant=0,viewed=0;
const intervals=[1,3,7,21];
function assigned(){
 const now=db.reviewed[today]??={ids:[],grades:{}};
 if(now.ids.length)return now;
 const due=pool.filter(x=>db.schedule[x.id]?.due<=today).sort((a,b)=>db.schedule[a.id].due.localeCompare(db.schedule[b.id].due)||db.schedule[a.id].level-db.schedule[b.id].level);
 const dates=[1,7,3,21].map(n=>shift(today,-n));
 function use(x){
  if(x&&now.ids.length<5&&!now.ids.includes(x.id)&&!now.ids.some(id=>byId[id].en===x.en))now.ids.push(x.id);
 }
 due.forEach(use);
 const fresh=pool.filter(x=>!db.schedule[x.id]&&x.s.date<today);
 for(const d of dates){
  const prev=byId[db.daily[d]?.id];
  use(prev&&!db.schedule[prev.id]?prev:fresh.find(x=>x.s.date===d))
 }
 const sorted=fresh.sort((a,b)=>a.i-b.i||b.s.date.localeCompare(a.s.date));
 sorted.forEach(use);
 save();return now
}
const batch=assigned();
function schedule(x,ok){
 const last=db.schedule[x.id];
 const level=ok?Math.min(3,(last?.level??-1)+1):0;
 db.schedule[x.id]={level,due:shift(today,intervals[level]),on:today,ok};
}
function grade(ok){
 const x=nextItem();if(!shown||!x)return;
 schedule(x,ok);batch.grades[x.id]=ok;shown=false;save();render();
 toast((ok?'다음 복습 ':'다시 도전 ')+short(db.schedule[x.id].due))
}
const nextItem=()=>byId[batch.ids.find(id=>!(id in batch.grades))];
const btn=(act,label,arg='',cls='')=>`<button class="${cls}" data-act="${act}" data-arg="${esc(arg)}">${esc(label)}</button>`;
const link=(url,label,cls='',ext=false)=>`<a class="btn ${cls}" href="${esc(url)}" ${ext?'target="_blank" rel="noopener noreferrer"':''}>${esc(label)}</a>`;
const sayBtn=(t,label='▶ 듣기')=>btn('speak',label,t,'sm');
const details=(label,body)=>`<details><summary>${esc(label)}</summary>${body}</details>`;
const card=(body,cls='')=>`<section class="card ${cls}">${body}</section>`;
const title=(k,h,p='')=>`<div class="kicker">${k}</div><h2>${h}</h2>${p?'<p class="notes">'+p+'</p>':''}`;
const en=t=>`<p class="en" lang="en">${esc(t)}</p>`;
const qlist=lines=>'<ul class="list">'+lines.map(t=>`<li class="line"><span lang="en">${esc(t)}</span>${sayBtn(t)}</li>`).join('')+'</ul>';
const actions=(...args)=>'<div class="actions">'+args.join('')+'</div>';
const split=(a,b)=>'<div class="grid"><div class="stack">'+a+'</div><div class="stack">'+b+'</div></div>';
const next=(dest,t)=>actions(link('#'+dest,t+' →','primary'));
const cardUrl=s=>'../cards/'+encodeURIComponent(s.id)+'.html#lesson';
const goCard=()=>actions(link(cardUrl(song),'수업 카드 ↗','',true),song.quest?link('../cards/'+song.quest,'Quest Game ↗','',true):'');
function silence(){window.speechSynthesis?.cancel();document.querySelectorAll('audio').forEach(a=>a.pause())}
function say(t,then,rate=.92){
 silence();
 if(!window.speechSynthesis){toast('기기 음성을 사용할 수 없어요.');then?.();return}
 const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=rate;
 u.onend=()=>then?.();u.onerror=()=>{if(then)then()};speechSynthesis.speak(u)
}
function startThree(){
 const el=$('#count');if(!el)return;
 const id=++tickNo;clearInterval(ticking);let n=3;
 el.textContent='3초';ticking=setInterval(()=>{
 if(tickNo!==id||!el.isConnected)return clearInterval(ticking);
 n--;el.textContent=n>0?n+'초':'지금 말해 보세요!';
 if(!n)clearInterval(ticking);
 },1000)
}
function countdown(){return '<div class="actions">'+btn('three','3초 도전','','soft')+'<span id="count" class="tick" aria-live="polite"></span></div>'}
function review(){
 const x=nextItem(),n=Object.keys(batch.grades).length,total=batch.ids.length;
 const dots='<div class="dots">'+batch.ids.map(k=>'<i class="'+(k in batch.grades?(batch.grades[k]?'ok':'retry'):'')+'"></i>').join('')+'</div>';
 let a='<div class="row"><b class="kicker">보지 않고 말하기　'+n+' / '+total+'</b>'+dots+'</div>';
 if(x){
  a+=`<div><p class="big">${esc(x.ko)}</p><p class="sub">${short(x.s.date)} · ${esc(x.s.song)}</p></div>`;
  if(shown)a+='<div class="answer">'+en(x.en)+sayBtn(x.en)+'</div><p class="sub">뜻이 통하는 다른 표현도 괜찮아요. 3초 안에 말을 시작했나요?</p>'+actions(btn('grade','막혔어요 · 내일','no'),btn('grade','스스로 말했어요','yes','yes'));
  else a+='<p class="notes">영어가 떠오르면 바로 소리 내어 말하세요. 문장을 끝내는 시간은 자유예요.</p>'+countdown()+actions(btn('show','말했어요 · 예시 보기','','primary'),btn('show','잘 모르겠어요'));
 }else{
  a+='<h2>'+(total?'오늘 복습을 마쳤어요':'오늘 예정된 복습을 마쳤어요')+'</h2><p>스스로 말한 표현 '+Object.values(batch.grades).filter(Boolean).length+'개 · 내일 다시 볼 표현 '+Object.values(batch.grades).filter(v=>!v).length+'개</p>'+next('mine','내 문장 3개 만들기')
 }
 const log=batch.ids.filter(k=>k in batch.grades).map(k=>'<li>'+esc(byId[k].ko)+'<br><small>다음 복습 '+short(db.schedule[k].due)+'</small></li>').join('');
 return split(card(a,'hero')+(log?card('<h3>오늘 말한 표현</h3><ul class="list">'+log+'</ul>'):''),
 card(title('매일 40분','처음 5분은 기억으로','복습일이 된 표현부터 꺼냅니다. 빈자리는 어제와 일주일 전 수업을 우선해 채워요.')+'<div class="pane"><b>1일 → 3일 → 7일 → 21일</b><p class="sub">잘 말하면 간격이 늘어나고, 막히면 다음 날부터 다시 시작해요.</p></div>'+link('#mine','오늘의 곡으로 연습하기 →'))+
 card('<h3>한국어만 보고 더 연습하기</h3><p class="notes">선택한 곡의 세 표현을 자유롭게 연습해요. 복습일은 바뀌지 않아요.</p>'+btn('extra','3초 말하기 시작')))
}
function extra(){
 const [ko,e]=song.items[challenge%3];
 return card(title('추가 연습 · '+(challenge%3+1)+' / 3',esc(ko))+countdown()+details('말한 뒤 확인하기',en(e)+sayBtn(e))+actions(btn('extraNext','다음 문장','','primary'),btn('backReview','복습으로 돌아가기')))
}
function mine(){
 const w=work(),x=focus();
 const choices=song.items.map(([ko],i)=>btn('pick',(w.i===i?'✓ ':'')+ko,i,w.i===i?'active':'')).join('');
 const prompts=['오늘 나에게 있었던 일','센터에서 동료나 거래처에 할 말','상대에게 되물을 질문'];
 const rows=prompts.map((p,i)=>`<div class="pane"><b>${i+1}. ${p}</b><textarea data-field="mine" data-i="${i}" aria-label="${p}" rows="2" placeholder="먼저 말하고, 원하면 영어로 적어 두세요.">${esc(w.mine[i])}</textarea><label class="line"><input type="checkbox" data-field="said" data-i="${i}" ${w.said[i]?'checked':''}>소리 내어 말했어요</label></div>`).join('');
 return split(card(title('YOUR TURN · 5분','예문을 보기 전에 내 문장 3개','우리말의 뜻을 가져와 상황을 바꿔 보세요. 세 문장을 한 번에 녹음해도 좋아요.')+'<p class="answer"><b>'+esc(x.ko)+'</b></p>'+recorder(today+'-'+song.id+'-own-'+w.i,90)+rows+actions(btn('commit','오늘의 표현으로 저장 →','','primary'),btn('coach','내 문장 AI 교정 요청'))+'<p class="sub">말하기 체크로 저장할 수 있어요. AI 교정은 적어 둔 문장만 복사하며, 녹음은 보내지 않아요.</p>'),
 card(title('오늘 한 가지','집중할 뜻을 고르세요',esc(song.song))+'<div class="stack">'+choices+'</div><p class="sub">나머지 두 문장은 가볍게 들어 보세요. 하루에 한 개만 이번 주 목표에 추가해요.</p>')+
 card('<h3>3문장으로 늘리기</h3><p>답을 말하고, 이유와 구체적인 경험을 한 가지씩 덧붙여 보세요.</p>'+details('시작 힌트','<p>I think …</p><p>That’s because …</p><p>For example, last week …</p>')+goCard()))
}
function expand(){
 const x=focus(),w=work(),dr=drills[song.date]?.[w.i];
 const pairs=song.examples[w.i]||[];
 const variants=dr?dr[1].split('|'):contexts;
 return split(card(title('패턴 확장 · 5분',esc(x.ko))+en(x.en)+actions(sayBtn(x.en),' <span class="tag">집중 표현</span>')+
 (dr?'<b>'+esc(dr[0])+'</b>':'<p>주어나 시간, 장소를 바꿔 보고 마지막에는 질문으로 바꿔 보세요.</p>')+
 '<div class="pane"><div class="row"><b>응용 '+(variant+1)+' / 5</b>'+btn('variant','다음 상황 ↻')+'</div><p>'+esc(dr?drillPrompts[song.date][w.i][variant]:contexts[variant])+'</p>'+ (dr?details('바꿔 말한 예시',en(variants[variant])+sayBtn(variants[variant])):'')+'<textarea data-field="variation" rows="2" aria-label="응용 문장" placeholder="내가 바꿔 말한 문장">'+esc(db.notes[x.id+variant])+'</textarea></div>'+
 (pairs.length?details('수업 카드 예문',pairs.map(([e,k])=>'<div>'+en(e)+esc(k)+' '+sayBtn(e)+'</div>').join('')):'')+
 details('질문으로 연결하기',qlist(dr?dr[2].split('|'):['When did that happen?','How did you feel about it?']))+next('sound','듣고 따라 하기')),
 card('<h3>나머지 두 표현</h3>'+song.items.filter((_,i)=>i!==w.i).map(([k,e])=>details(k,en(e)+sayBtn(e))).join('')+goCard())+
 card('<h3>오늘의 표현</h3><p class="sub">'+(db.daily[today]?.id===x.id?'이번 주 대화에서 써 볼 표현으로 저장했어요.':'내 문장 3개를 말한 뒤 이번 주 목표에 추가하세요.')+'</p>'+link('#mine','내 문장으로 돌아가기')))
}
function sound(){
 const x=focus(), saved=db.clips[song.id],fixed=interviews[song.date], url=saved||fixed?.[1];
 const finder='https://www.youtube.com/results?search_query='+encodeURIComponent(song.artist+' interview English');
 const source=url?link(url,saved?'저장한 영상 열기 ↗':fixed[0]+' ↗','primary',true):link(finder,'가수 인터뷰 찾기 ↗','primary',true);
 return split(card(title('쉐도잉 · 5분','목소리와 리듬 따라가기','인터뷰에서 질문과 답이 이어지는 3~5분을 고르세요. 짧은 한 문장을 듣고, 멈추고, 같은 박자로 따라 말하세요.')+actions(source,link(cardUrl(song),'수업의 원음 링크 ↗','',true))+
 details('내 인터뷰 영상 저장하기','<label>영상 주소<input type="url" id="clipLink" value="'+esc(saved)+'" placeholder="https://…"></label>'+btn('clip','주소 저장')+'<small>비우고 저장하면 기본 링크로 돌아갑니다.</small>')+
 '<div class="pane"><b>듣기 → 동시에 말하기 → 혼자 녹음하기</b><p>영상의 한 문장을 골라 강하게 들리는 단어 두 개를 적으세요.</p><input data-field="stress" aria-label="강세 단어" value="'+esc(work().stress)+'" placeholder="내가 들은 강세 단어"></div>'+
 recorder(today+'-'+song.id+'-shadow',45)+'<p class="sub">이어폰을 끼고 원음과 녹음을 번갈아 들으세요. 강하게 읽은 단어와 쉬는 위치를 비교하세요.</p>'+next('chat','질문에 답하기')),
 card('<h3>오늘 문장 강세</h3>'+en(drills[song.date]?.[work().i]?.[3]||x.en)+sayBtn(x.en,'▶ 기기 합성 음성')+'<p class="sub">대문자로 강조한 음절에 힘을 주고 기능어는 가볍게 읽어요.</p>')+
 card('<h3>소리 구별하기</h3>'+[['slip','sleep'],['will','wheel']].map(([a,b])=>'<div class="pane">'+actions(sayBtn(a,a+' /ɪ/'),sayBtn(b,b+' /iː/'))+btn('contrast','무작위로 듣기',a+'|'+b,'sm')+'<div class="guess"></div></div>').join('')+'<p class="sub">/ɪ/는 혀에 힘을 덜 주고, /iː/는 혀 앞부분을 높여 길게 말해 보세요.</p>'))
}
function chat(){
 const s=scenes[scene],q=s.q[turn];
 return split(card(title('실전 회화 · 5분',s.name,esc(s.setting))+
 '<label>상황 선택<select id="scene">'+scenes.map((s,i)=>'<option value="'+i+'" '+(scene===i?'selected':'')+'>'+s.name+'</option>').join('')+'</select></label>'+
 '<div class="pane"><div class="row"><b>질문 '+(turn+1)+' / 5</b><span class="tick" id="count"></span></div>'+actions(btn('question','▶ 질문 듣고 3초 안에 시작','','primary'),btn('slow','천천히 다시 듣기'))+details('질문 글로 보기',en(q))+'<p>대답 → 이유 → 내 경험을 이어 말한 뒤 상대에게도 물어보세요.</p>'+recorder(today+'-dialog-'+scene+'-'+turn,60)+details('답한 뒤 예시 듣기',en(s.a[turn])+sayBtn(s.a[turn]))+'</div>'+
 actions(btn('turn','이전 질문',-1),turn===4?link('#repeat','재말하기 →','primary'):btn('turn','다음 질문 →',1,'primary'))),
 card('<h3>AI와 자유롭게 주고받기</h3><p>오늘 표현을 써서 질문하고, 답을 듣고, 다시 물어보세요.</p>'+btn('role','AI 역할극 시작','','soft')+'<p class="sub">요청문을 복사해 ChatGPT에 붙여넣고 음성 대화를 시작하세요.</p>')+
 card('<h3>말이 막힐 때 · 50문장</h3><select id="bridge" aria-label="상황별 표현">'+Object.keys(bridges).map((k,i)=>'<option value="'+i+'" '+(bridge===i?'selected':'')+'>'+k+'</option>').join('')+'</select>'+
 Object.values(bridges)[bridge].map(pair=>{const [e,k]=pair.split('|');return details(k,en(e)+sayBtn(e))}).join('')))
}
function repeat(){
 const seq=[4,3,2,1],mins=seq[round];
 return split(card(title('4 / 3 / 2 + 1분 · 10분','같은 이야기를 더 짧게','첫 세 번은 같은 내용을 말하세요. 마지막 1분은 핵심만 내 말로 정리하세요.')+
 '<label>오늘 이야기할 주제<input data-field="subject" value="'+esc(work().subject||({'2027-01-01':"올해 내가 힘이 되어 주고 싶은 사람",'2026-12-31':"새해에 얼른 만나고 싶은 사람, 얼른 해 보고 싶은 일",'2026-12-30':"올해 내가 성장한 순간과 곁에 있어 준 사람",'2026-12-29':"요즘 걱정하는 일과 나를 안심시켜 준 한마디",'2026-12-28':"올해가 가기 전에 솔직하게 전하고 싶은 말",'2026-12-25':"올해 크리스마스에 보고 들은 것과 내년에 바라는 일",'2026-12-24':"늦을 뻔했던 모임과 도착했을 때의 분위기",'2026-12-23':'첫눈 오는 날의 사무실 분위기','2026-12-22':'연락을 기다리며 자꾸 하게 되는 일','2026-12-21':'시간을 놓친 날과 다음에 다르게 할 일','2026-12-17':'진심으로 고마웠던 일과 다음 초대 계획','2026-12-18':'있는 그대로 편하게 대화할 수 있는 사람'})[song.date]||(song.date==='2026-12-16'?'망설이다가 질문을 못 한 순간과 다음에는 하고 싶은 말':'이번 주 일이나 가족에게 생긴 변화'))+'"></label>'+
 actions(...seq.map((n,i)=>btn('round',n+'분',i,i===round?'active':'')))+
 '<div class="pane"><b>'+mins+'분 · '+['사건과 배경, 내 생각까지 자세히','같은 이야기를 예시 한 개로','멈춤을 줄이고 자연스럽게','한 문장으로 요점 짚기'][round]+'</b>'+recorder(today+'-'+song.id+'-round-'+mins,mins*60)+'</div>'+
 (round<3?actions(btn('round','다음 '+seq[round+1]+'분 →',round+1,'primary')):next('week','이번 주 대화 준비'))),
 card('<h3>다시 들으며 확인하기</h3>'+['같은 말을 반복한 부분','한국어가 먼저 떠오른 순간','더 쉽게 말할 수 있는 표현'].map((t,i)=>'<label>'+t+'<textarea rows="2" data-field="reflection'+i+'">'+esc(work()['reflection'+i])+'</textarea></label>').join('')+link('#report','금요일 2분 측정 →')))
}
function targets(){
 const keys=Object.keys(db.goals).filter(k=>k<=week).sort();
 let carry=[];
 for (const k of keys){
  if(k===week)break;
  const g=db.goals[k];carry=[...new Set([...carry,...g.ids])].filter(id=>!g.used[id]&&byId[id])
 }
 const current=db.goals[week]??={ids:[],used:{}};
 return [...new Set([...carry,...current.ids])].filter(id=>byId[id]);
}
function weekView(){
 const ids=targets(),g=db.goals[week],plan=db.plans[week]??=[{date:shift(week,2),time:'20:00'},{date:shift(week,5),time:'10:00'}];
 const total=ids.filter(id=>g.used[id]).length;
 const dailyPractice=db.checks['recall'+today]??={};
 const picks=songs.filter(s=>s.date>=week&&s.date<=today).slice(0,5).map(s=>byId[s.id+(['2026-12-21','2026-12-22','2026-12-23'].includes(s.date)?'_1':['2026-12-24','2026-12-16','2026-12-18'].includes(s.date)?'_2':'_0')]).filter(x=>!ids.includes(x.id));
 return split(card(title('실제 대화 · 주 2회','이번 주에 직접 써 볼 표현','이번 주에 저장한 표현을 매일 한 번씩 꺼내 보세요. 실제 대화에서 쓴 것만 체크하세요.')+
 '<div class="row"><b>'+short(week)+' ~ '+short(shift(week,6))+'</b><span class="tag">'+total+'개 사용 · 목표 5개</span></div>'+
 (ids.length?ids.map(id=>{const x=byId[id];return '<div class="pane"><p>'+esc(x.ko)+'</p>'+details('말한 후 확인',en(x.en)+sayBtn(x.en))+'<label class="line"><input type="checkbox" data-field="dailyPractice" data-id="'+id+'" '+(dailyPractice[id]?'checked':'')+'>오늘 혼자 말했어요</label><label class="line"><input type="checkbox" data-field="used" data-id="'+id+'" '+(g.used[id]?'checked':'')+'>실제 대화에서 사용함'+(!g.ids.includes(id)?' · 이월':'')+'</label></div>'}).join(''):'<p class="tip">내 문장 3개를 말하고 첫 표현을 저장해 보세요.</p>')+
 '<p class="sub">못 쓴 표현은 다음 주에도 남아요. 오늘 처음 배운 표현은 내일 복습에 나옵니다.</p>'+actions(link('#mine','내 문장 연습'),btn('weeklyAI','이번 주 대화 연습'))+
 (picks.length?details('이번 주 다른 수업에서 추가하기',picks.map(x=>'<p>'+btn('addGoal',x.ko,x.id)+'</p>').join('')):'')+
 details('금요일 · 이번 주 무작위 테스트','<p>말하지 못한 표현은 다음 날 복습에 다시 넣습니다.</p>'+btn('friday','한 문장 뽑기')+'<div id="random"></div>')),
 card('<h3>25분 대화 일정</h3><p class="sub">한국 시간으로 제안한 일정입니다. 실제 약속에 맞춰 바꾸고 캘린더에 추가하세요.</p>'+plan.map((p,i)=>`<div class="pane"><b>${i+1}회차</b><label>날짜<input data-plan="${i}" data-k="date" type="date" min="${week}" max="${shift(week,6)}" value="${p.date}"></label><label>시각<input type="time" data-plan="${i}" data-k="time" value="${p.time}"></label><label class="line"><input type="checkbox" data-plan="${i}" data-k="done" ${p.done?'checked':''}>대화 완료</label></div>`).join('')+btn('ics','일정 파일 받기 (.ics)')+'<p class="sub">5분 안부 → 15분 일·가족·취미 이야기 → 5분 질문과 피드백</p>'+link('#report','12주 목표와 기록 →')))
}
function updateMetrics(fromText=false){
 const text=$('#text').value;
 if(fromText){
  $('#words').value=(text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length;
  if(text.trim())$('#switches').value=(text.match(/[가-힣]+(?:\s+[가-힣]+)*/g)||[]).length;
 }
 const w=Number($('#words').value),sec=Number($('#duration').value);
 $('#wpm').textContent=sec>0&&w?Math.round(w*60/sec):'—';
}
function series(){
 const groups=[0,1,2,3].map(i=>shift(week,(viewed-3+i)*7));
 const rows=groups.map(k=>db.entries[k]);
 return '<div class="row"><h3>4주 비교</h3>'+actions(btn('period','← 4주',-4,'sm'),viewed<0?btn('period','4주 →',4,'sm'):'')+'</div>'+
 ['분당 단어 수','2초 초과 멈춤','한국어 전환'].map((label,i)=>{
  const key=['wpm','pauses','switches'][i],max=Math.max(1,...rows.map(r=>r?.[key]||0));
  return '<div><b>'+label+'</b>'+rows.map((r,j)=>'<div class="line"><small>'+shift(groups[j],4).slice(5)+'</small><span class="bar"><i style="width:'+((r?.[key]||0)/max*100)+'%"></i></span><b>'+(r?.[key]??'—')+'</b></div>').join('')+'</div>'
 }).join('')+'<small>금요일 기준 · — 는 기록 없음</small>';
}
function report(){
 const r=db.entries[week]||{};
 return split(card(title('금요일 · 같은 질문으로 2분','Tell me about yourself.','내 일과 가족, 취미를 준비 없이 말하세요. 녹음을 끝내면 실제 길이와 2초를 넘는 무음 구간을 추정해요.')+
 recorder('test-'+week,120,true)+
 '<label>영어 받아쓰기 또는 직접 입력<textarea rows="4" id="text" placeholder="녹음을 들으며 고쳐 쓰거나 아래 숫자만 입력하세요.">'+esc(r.text)+'</textarea></label>'+
 '<div class="split">'+[['duration','녹음 길이(초)',120],['words','영어 단어 수',''],['pauses','2초 초과 멈춤',''],['switches','한국어 전환','']].map(([k,l,d])=>'<label>'+l+'<input type="number" id="'+k+'" min="0" step="1" value="'+(r[k]??d)+'"></label>').join('')+'</div>'+
 '<p class="sub">무음 감지는 주변 소음에 영향을 받아요. 한국어 전환은 한 덩어리를 한 번으로 세고, 없으면 0을 입력하세요. 인식이 안 되면 직접 입력할 수 있어요.</p>'+
 '<div class="row"><div><b class="num" id="wpm">'+(r.wpm||'—')+'</b> 단어/분</div>'+btn('log','이번 주 기록 저장','','primary')+'</div>'+
 '<div id="result" class="sub">'+(r.date?esc(r.date)+' 저장됨 · '+r.wpm+'단어/분 · 멈춤 '+r.pauses+'회 · 한국어 '+r.switches+'회':'같은 주에 다시 저장하면 최신 기록으로 갱신합니다.')+'</div>')+
 card('<h3>6주차와 12주차 · 실제 대화 점검</h3><p>준비 없이 15분 동안 일·가족·취미를 영어로 이야기하고, 상대에게 질문을 세 번 이상 되묻기</p>'+[6,12].map(i=>{
 let z=db.checks[i]||{};return '<div class="pane"><b>'+i+'주차 · '+short(shift(db.start,7*(i-1)+4))+'</b><div class="split"><label>대화 시간(분)<input type="number" min="0" data-check="'+i+'" data-k="mins" value="'+esc(z.mins)+'"></label><label>되물은 횟수<input type="number" min="0" data-check="'+i+'" data-k="asks" value="'+esc(z.asks)+'"></label></div><label class="line"><input type="checkbox" data-check="'+i+'" data-k="topics" '+(z.topics?'checked':'')+'>세 주제를 준비 없이 말했어요</label><strong id="check'+i+'">'+checkText(z)+'</strong></div>'
 }).join('')),
 card(series())+card('<h3>기록 관리</h3><p class="sub">같은 기기와 브라우저에서 이어집니다. 사이트 데이터를 지우면 기록도 사라져요. 녹음은 개별 다운로드하고, 학습 기록은 JSON 파일로 보관하세요.</p>'+actions(btn('backup','학습 기록 받기'),btn('csv','주간 기록 CSV'))+details('이전 주 녹음 듣기',btn('listClips','녹음 목록 보기')+'<div id="savedList"></div>')))
}
function checkText(z){return z.mins>=15&&z.asks>=3&&z.topics?'목표 달성':'15분 · 질문 3개 · 주제 3개'}
function download(name,body,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type}));
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function calendar(){
 const arr=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GMP//Speaking//KO'];
 const stamp=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
 for(const [i,p] of db.plans[week].entries()){
  const d=new Date(p.date+'T'+p.time+':00+09:00');
  if(!Number.isFinite(+d)||p.date<week||p.date>shift(week,6))return toast('이번 주 날짜와 시각을 입력하세요.');
  arr.push('BEGIN:VEVENT','UID:gmp-'+week+'-'+i+'@can314eugene.github.io','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(d),'DTEND:'+stamp(new Date(+d+1500000)),'SUMMARY:GMP 영어 대화 연습 '+(i+1)+'회','END:VEVENT');
 }
 download('GMP-'+week+'.ics',[...arr,'END:VCALENDAR',''].join('\r\n'),'text/calendar;charset=utf-8')
}
function clockDisplay(){
 const sec=running?Math.max(0,Math.ceil((running-Date.now())/1000)):left;
 $('#clock').textContent=time(sec);$('#timer').textContent=running?'일시 정지':sec===0?'다시 시작':left===steps[routes.indexOf(tab)][2]*60?'시작':'계속';
 if(running&&sec<=0){running=0;left=0;toast('시간이 됐어요. 다음 연습으로 넘어가세요.')}
}
function resetTime(){
 running=0;const idx=routes.indexOf(tab);left=steps[idx][2]*60;
 $('#phase').textContent=idx===7?'금요일 · 2분':(idx+1)+' / 7 · '+steps[idx][2]+'분';
 $('#track').innerHTML=steps.slice(0,7).map((s,i)=>'<span style="flex:'+s[2]+'" class="'+(i===idx?'current':i<idx&&idx<7?'done':'')+'"></span>').join('');
 clockDisplay()
}
function toggleTime(){
 if(running){left=Math.max(0,Math.ceil((running-Date.now())/1000));running=0}
 else{if(!left)resetTime();running=Date.now()+left*1000}clockDisplay()
}
function commit(){
 const w=work(),x=focus();
 if(![0,1,2].every(i=>w.said[i]||w.mine[i]?.trim()))return toast('세 문장을 말한 뒤 체크하거나 직접 적어 주세요.');
 if(db.daily[today]?.id&&db.daily[today].id!==x.id&&!confirm('오늘의 집중 표현을 새 표현으로 바꿀까요?'))return;
 const g=db.goals[week]??={ids:[],used:{}};
 const old=db.daily[today]?.id;
 if(old&&!g.used[old])g.ids=g.ids.filter(k=>k!==old);
 db.daily[today]={id:x.id,song:song.id};w.learned=true;
 if(!g.ids.includes(x.id))g.ids.push(x.id);
 if(!db.schedule[x.id]||db.schedule[x.id].due>shift(today,1))db.schedule[x.id]={level:0,due:shift(today,1),on:today,ok:false};
 save();toast('이번 주 목표에 저장했어요.');location.hash='expand';
}
function promptAI(type){
 const x=focus(),lines=work().mine.filter(v=>v.trim());
 if(type==='coach'&&!lines.length)return toast('교정을 원하는 영어 문장을 먼저 한 개 이상 적어 주세요.');
 const goal=type==='weeklyAI'?targets().map(id=>byId[id].en).join(' / ')||x.en:x.en;
 const prompt=type==='coach'?
 '영어 회화 코치로서 내가 직접 만든 다음 문장만 교정해 줘. 한 번에 한 문장씩, 먼저 의미를 확인하고 자연스러운 표현은 유지해 줘. 고칠 부분 하나와 이유를 한국어로 짧게 말한 뒤 내가 다시 말할 때까지 기다려 줘. 오늘 연습한 표현은 '+x.en+'\n'+lines.join('\n'):
 'You are my English conversation partner. Role-play this situation: '+(type==='weeklyAI'?'A 25-minute chat about work, family and hobbies.':scenes[scene].setting)+' Ask just one short question at a time, wait for my answer and ask follow-up questions based on what I say. Let me ask three questions too. Help me practice these ideas naturally without showing model answers: '+goal+' Accept natural alternatives. If I get stuck, give one short cue. Ask for clarification once. At the end, list what I actually used and correct just one sentence in Korean. Begin in English.';
 $('#handoff')?.remove();
 const box=document.createElement('section');box.id='handoff';box.className='card';
 box.innerHTML='<h3>ChatGPT로 연습 이어가기</h3><p>아래 내용을 확인하고 복사한 뒤 새 대화에 붙여넣으세요. 실명이나 회사 내부 정보는 빼 주세요.</p><textarea id="promptText" rows="5" aria-label="AI 연습 요청문">'+esc(prompt)+'</textarea>'+actions(btn('copy','요청문 복사','','primary'),link('https://chatgpt.com/','ChatGPT 열기 ↗','',true),btn('close','닫기'));
 $('#view').prepend(box);box.scrollIntoView({block:'center'});
}
function render(){
 silence();clearInterval(ticking);tickNo++;
 $('nav').innerHTML=steps.map(([key,label])=>'<a href="#'+key+'" '+(key===tab?'aria-current="page"':'')+'>'+label+'</a>').join('');
 $('#view').innerHTML=({review:practiceExtra?extra:review,mine,expand,sound,chat,repeat,week:weekView,report})[tab]();
 hydrateAudio();save()
}
function navigate(){
 if(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())!==today)return location.reload();
 if(recording)stopRec();tab=route();shown=false;practiceExtra=false;resetTime();render();window.scrollTo(0,0)
}
let practiceExtra=false,previousRandom='';
function log(){
 const r={text:$('#text').value,date:today};
 for(const k of ['duration','words','pauses','switches']){
  const val=$('#'+k).value;
  if(val===''||!Number.isInteger(+val)||+val<(['duration','words'].includes(k)?1:0))return toast('시간, 단어 수와 두 가지 횟수를 확인해 주세요.');
  r[k]=+val
 }
 r.wpm=Math.round(r.words*60/r.duration);
 db.entries[week]=r;save();render();toast('이번 주 말하기 기록을 저장했어요.')
}
async function handle(b){
 const a=b.dataset.act,arg=b.dataset.arg;
 if(recording&&!['rec','erase'].includes(a))return toast('녹음을 먼저 끝내 주세요.');
 switch(a){
 case 'show':shown=true;render();break;
 case 'grade':grade(arg==='yes');break;
 case 'extra':practiceExtra=true;challenge=0;render();break;
 case 'extraNext':challenge++;render();break;
 case 'backReview':practiceExtra=false;render();break;
 case 'speak':say(arg);break;
 case 'three':startThree();break;
 case 'pick':{
  const w=work();if(+arg===w.i)return;
  if((w.mine.some(Boolean)||w.said.some(Boolean))&&!confirm('집중 표현을 바꾸면 지금 입력한 세 문장과 체크가 초기화돼요. 바꿀까요?'))return;
  w.i=+arg;w.mine=['','',''];w.said=[];w.learned=false;variant=0;render();break
 }
 case 'commit':commit();break;
 case 'variant':variant=(variant+1)%5;render();break;
 case 'role':case 'weeklyAI':case 'coach':promptAI(a);break;
 case 'copy':try{await navigator.clipboard.writeText($('#promptText').value);toast('복사했어요. ChatGPT에 붙여넣으세요.')}catch{$('#promptText').select();toast('선택한 내용을 복사해 주세요.')}break;
 case 'close':$('#handoff')?.remove();break;
 case 'clip':{
  const v=$('#clipLink').value.trim();
  if(v){try{if(new URL(v).protocol!=='https:')throw Error()}catch{return toast('https로 시작하는 전체 주소를 확인해 주세요.')}}
  db.clips[song.id]=v;render();break
 }
 case 'contrast':{
  const words=arg.split('|'),choice=words[Math.floor(Math.random()*2)];
  const holder=b.nextElementSibling;holder.innerHTML=actions(...words.map(w=>btn('guess',w,choice,'sm')));say(choice);break
 }
 case 'guess':toast(b.textContent===arg?'정답이에요!':'들은 단어는 '+arg+'예요.');say(arg);break;
 case 'question':case 'slow':{
  const old=$('#count');clearInterval(ticking);const serial=++tickNo;old.textContent='듣는 중…';
  say(scenes[scene].q[turn],()=>{if(old.isConnected&&serial===tickNo)startThree()},a==='slow'?.68:.95);break
 }
 case 'turn':turn=Math.max(0,Math.min(4,turn+Number(arg)));render();break;
 case 'round':round=+arg;render();break;
 case 'ics':calendar();break;
 case 'addGoal':if(!targets().includes(arg))db.goals[week].ids.push(arg);if(!db.schedule[arg])schedule(byId[arg],false);render();break;
 case 'friday':{
  const all=[...new Set([...targets(),...pool.filter(x=>x.s.date>=week&&x.s.date<=today).map(x=>x.id)])];
  const choices=all.length>1?all.filter(k=>k!==previousRandom):all;
  const x=byId[choices[Math.floor(Math.random()*choices.length)]]||focus();previousRandom=x.id;
  $('#random').innerHTML='<p class="big">'+esc(x.ko)+'</p>'+countdown()+details('말한 뒤 확인하기',en(x.en)+actions(sayBtn(x.en),btn('again','내일 다시 보기',x.id)));break
 }
 case 'again':schedule(byId[arg],false);save();toast('내일 복습으로 저장했어요.');break;
 case 'rec':await record(b.closest('.rec'));break;
 case 'erase':{
  if(recording)return;
  const el=b.closest('.rec');if(!confirm('이 녹음 한 개를 삭제할까요?'))return;
  await clipStore(el.dataset.clip,'delete');el.querySelector('.saved').innerHTML='';toast('녹음을 삭제했어요.');break
 }
 case 'log':log();break;
 case 'period':viewed=Math.min(0,viewed+Number(arg));render();break;
 case 'backup':download('GMP-'+today+'.json',JSON.stringify(db,null,2),'application/json');break;
 case 'csv':download('GMP-'+today+'.csv','\ufeff주 시작일,측정일,시간(초),영어 단어,분당 단어,멈춤,한국어 전환\n'+Object.keys(db.entries).sort().map(k=>{const r=db.entries[k];return [k,r.date,r.duration,r.words,r.wpm,r.pauses,r.switches].join(',')}).join('\n'),'text/csv');break;
 case 'listClips':{
  const list=await clipStore(null,'getAllKeys');
  const area=$('#savedList');if(!area)return;
  area.innerHTML=list.length?list.reverse().map(key=>'<div class="rec" data-clip="'+esc(key)+'"><small>'+esc(key)+'</small><div class="saved"></div></div>').join(''):'아직 녹음이 없어요.';
  area.querySelectorAll('.rec').forEach(el=>clipStore(el.dataset.clip).then(row=>showAudio(el,row)));break
 }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(b)handle(b).catch(err=>{console.error(err);toast('브라우저의 저장 권한을 확인해 주세요.')})
});
document.addEventListener('input',e=>{
 const el=e.target,d=el.dataset,v=el.type==='checkbox'?el.checked:el.value;
 if(d.field==='dailyPractice'){db.checks['recall'+today][d.id]=v;save();return}
 if(d.field==='used'){db.goals[week].used[d.id]=v;save();render();return}
 if(d.field==='variation')db.notes[focus().id+variant]=v;
 else if(d.field==='mine'||d.field==='said')work()[d.field][d.i]=v;
 else if(d.field)work()[d.field]=v;
 else if(d.plan)db.plans[week][d.plan][d.k]=v;
 else if(d.check){const z=db.checks[d.check]??={};z[d.k]=v;$('#check'+d.check).textContent=checkText(z)}
 else if(['duration','text','words'].includes(el.id))return updateMetrics(el.id==='text');
 else return;
 save()
});
document.addEventListener('change',e=>{
 if(e.target.id==='song'){
  if(recording){e.target.value=song.id;toast('녹음을 먼저 끝내 주세요.');return}
  const url=new URL(location.href);url.searchParams.set('song',e.target.value);url.hash='mine';location.assign(url)
 }
 if(e.target.id==='scene'){scene=+e.target.value;turn=0;stopRec();render()}
 if(e.target.id==='bridge'){bridge=+e.target.value;stopRec();render()}
});
$('#stamp').textContent=short(today)+'　·　'+wd+'주차';
$('#song').innerHTML=songs.map(s=>'<option value="'+esc(s.id)+'" '+(s.id===song.id?'selected':'')+'>'+s.date.slice(5)+'　'+esc(s.song)+'</option>').join('');
$('#timer').onclick=toggleTime;$('#reset').onclick=resetTime;
setInterval(clockDisplay,300);window.addEventListener('hashchange',navigate);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!recording&&new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())!==today)location.reload()});
navigate();
if(ephemeral)toast('저장소에 접근할 수 없어 임시로 연습합니다.');
