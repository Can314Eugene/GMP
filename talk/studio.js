'use strict';
let recording=null, audioUrls=[], recEpoch=0;
const recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
function clipStore(key,op='get',value){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('gmp-talk-records',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('audio');
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
   const db=req.result, tx=db.transaction('audio',op==='get'?'readonly':'readwrite');
   const bucket=tx.objectStore('audio'), action=op==='put'?bucket.put(value,key):bucket[op](key);
   tx.oncomplete=()=>{db.close();resolve(action.result)};
   tx.onabort=tx.onerror=()=>{db.close();reject(tx.error)};
  };
 });
}
function recorder(key,seconds=60,measure=false){
 return `<div class="rec" data-clip="${esc(key)}" data-limit="${seconds}">
 ${measure?'<label class="line"><input type="checkbox" id="dictate" '+(recognition?'':'disabled')+'><span>영어 자동 받아쓰기 '+(recognition?'(선택)':'지원되지 않음')+'</span></label><small>선택하면 브라우저의 음성 인식 서비스로 음성이 전송될 수 있어요. 영어 인식은 한국어를 놓칠 수 있어 직접 수정해 주세요.</small>':''}
 <div class="actions"><button data-act="rec">● 녹음 시작</button><span class="counter sub">최대 ${time(seconds)}</span></div>
 <div class="saved"></div><small>다시 녹음하면 이 항목의 이전 녹음이 바뀌어요.</small></div>`;
}
function showAudio(el,obj){
 if(!el?.isConnected||!obj)return;
 const url=URL.createObjectURL(obj.blob);audioUrls.push(url);
 const ext=obj.blob.type.includes('mp4')?'m4a':obj.blob.type.includes('ogg')?'ogg':'webm';
 el.querySelector('.saved').innerHTML=`<audio controls preload="metadata" src="${url}"></audio>
 <div class="row"><small>${esc(obj.date)} · ${time(Math.round(obj.sec))} ${obj.ephemeral?'· 임시 보관':''}</small><div class="actions"><a class="btn sm" href="${url}" download="GMP-${esc(el.dataset.clip)}.${ext}">다운로드</a><button class="sm" data-act="erase">녹음 삭제</button></div></div>`;
}
function hydrateAudio(){
 audioUrls.forEach(u=>URL.revokeObjectURL(u));audioUrls=[];
 document.querySelectorAll('.rec').forEach(el=>clipStore(el.dataset.clip).then(row=>showAudio(el,row)).catch(()=>{}));
}
async function pauseCount(blob){
 const ctx=new AudioContext();
 try{
  const buf=await ctx.decodeAudioData(await blob.arrayBuffer()),x=buf.getChannelData(0),step=Math.round(buf.sampleRate*.04),power=[];
  for(let i=0;i<x.length;i+=step){
    let sum=0;
    for(let j=i;j<Math.min(x.length,i+step);j++)sum+=x[j]*x[j];
    power.push(Math.sqrt(sum/step));
  }
  const peak=[...power].sort((a,b)=>a-b)[Math.floor(power.length*.94)]||0;
  if(peak<.004)return null;
  let last=-1,count=0;
  for(let j=0;j<power.length;j++)if(power[j]>Math.max(.004,peak*.1)){
   if(last>=0&&(j-last-1)*.04>2)count++;
   last=j;
  }
  return count;
 }finally{await ctx.close()}
}
function stopRec(){
 if(!recording)return;
 const r=recording;
 if(r.pending){recording=null;recEpoch++;r.el.querySelector('[data-act=rec]').textContent='● 녹음 시작';return}
 if(r.rec.state!=='inactive')r.rec.stop();
}
async function record(el){
 if(recording){if(recording.el===el)stopRec();else toast('먼저 진행 중인 녹음을 끝내 주세요.');return}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('이 브라우저에서는 녹음할 수 없어요. 휴대폰 녹음 후 직접 기록해 주세요.');return}
 const btn=el.querySelector('[data-act=rec]'), count=el.querySelector('.counter'),limit=Number(el.dataset.limit),key=el.dataset.clip;
 const epoch=++recEpoch;
 const measure=!!el.querySelector('#dictate'),useASR=el.querySelector('#dictate')?.checked;
 recording={el,pending:true};btn.textContent='마이크 대기 · 취소';
 let stream;
 try{
  silence();
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(epoch!==recEpoch||!el.isConnected){stream.getTracks().forEach(t=>t.stop());return}
  const rec=new MediaRecorder(stream), chunks=[],started=performance.now();
  let timer,sr,active=true,transcript='';
  const elapsed=()=>Math.min(limit,(performance.now()-started)/1000);
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  rec.onstop=async()=>{
   const duration=elapsed();clearInterval(timer);active=false;
   stream.getTracks().forEach(t=>t.stop());try{sr?.stop()}catch{}
   btn.classList.remove('recording');btn.textContent='저장 중…';btn.disabled=true;
   count.textContent=time(Math.round(duration));recording=null;
   const blob=new Blob(chunks,{type:rec.mimeType||chunks[0]?.type||'audio/webm'});
   const row={blob,date:today,sec:Math.max(1,Math.round(duration))};
   if(blob.size>0){
    try{await clipStore(key,'put',row)}catch{row.ephemeral=true;toast('저장 공간이 부족해요. 녹음을 다운로드해 주세요.')}
    showAudio(el,row);
    if(measure){
     let pauses=null;
     try{pauses=await pauseCount(blob)}catch{}
     if(el.isConnected){
       $('#duration').value=row.sec;$('#pauses').value=pauses??'';$('#text').value=transcript.trim();$('#switches').value='';
       updateMetrics(true);toast('전사와 멈춤 횟수를 확인한 뒤 기록을 저장하세요.');
     }
    }
   }else toast('녹음 데이터가 없어요. 마이크를 확인해 주세요.');
   btn.disabled=false;btn.textContent='● 다시 녹음';
  };
  rec.start();recording={el,rec};btn.textContent='■ 녹음 끝내기';btn.classList.add('recording');
  if(useASR&&recognition){
   try{
    sr=new recognition();sr.lang='en-US';sr.continuous=true;
    sr.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)transcript+=e.results[i][0].transcript+' '};
    sr.onerror=e=>{if(e.error!=='no-speech'){sr.onend=null;toast('자동 인식이 중단됐어요. 녹음 후 직접 입력해 주세요.')}};
    sr.onend=()=>{if(active)try{sr.start()}catch{}};
    sr.start()
   }catch{toast('자동 인식을 시작하지 못했어요. 녹음은 계속됩니다.')}
  }
  timer=setInterval(()=>{count.textContent=time(Math.floor(elapsed()))+' / '+time(limit);if(elapsed()>=limit&&rec.state==='recording')rec.stop()},150)
 }catch(e){
  stream?.getTracks().forEach(t=>t.stop());if(epoch!==recEpoch)return;
  recording=null;btn.textContent='● 녹음 시작';count.textContent='마이크 권한을 확인하거나 직접 입력해 주세요.';
 }
}
window.addEventListener('pagehide',stopRec);
