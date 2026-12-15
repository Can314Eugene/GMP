(()=>{
 const tab=document.querySelector('[data-gmp-talk]'),lesson=document.getElementById('panel-lesson');
 if(!tab||!lesson||location.hash||location.protocol==='file:')return;
 const id=new URL(tab.href).searchParams.get('song');
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date());
 const seen='gmp-preview-'+id;
 try{
  if(localStorage.getItem(seen)===today||JSON.parse(localStorage.getItem('gmp-speaking-1')||'{}').sessions?.[today+id]?.learned)return;
 }catch{}
 const cues=[...lesson.querySelectorAll('.check-meaning')].slice(0,3);
 if(cues.length!==3)return;
 const style=document.createElement('style');
 style.textContent='#panel-lesson .gmp-first~*{display:none!important}.gmp-first{padding:20px 18px;border-radius:16px;background:white;border:1px solid #d8afbe;color:#432b38;font:15px/1.65 -apple-system,BlinkMacSystemFont,sans-serif;margin:15px 0}.gmp-first h3{font-size:18px;margin:0 0 6px}.gmp-first ol{padding-left:21px;margin:14px 0}.gmp-first li{margin-bottom:6px}.gmp-first a,.gmp-first button{display:inline-block;padding:10px 14px;margin:4px 6px 0 0;border:1px solid #713c57;border-radius:14px;background:#52243d;color:#fff;font:600 14px/1.5 -apple-system,BlinkMacSystemFont,sans-serif;cursor:pointer;text-decoration:none}.gmp-first button{background:white;color:#52243d}';
 document.head.append(style);
 const box=document.createElement('section');box.className='gmp-first';
 box.innerHTML='<h3>먼저 내 이야기로 말해 볼까요?</h3><p>아래 뜻 중 하나를 골라 내 일상, 업무, 질문으로 세 문장을 말해 보세요.</p><ol></ol><a>내 문장 만들기 →</a><button>수업 카드 바로 보기</button>';
 for(const cue of cues){const li=document.createElement('li');li.textContent=cue.textContent;box.querySelector('ol').append(li)}
 box.querySelector('a').href=tab.href;
 function reveal(){box.remove();style.remove();try{localStorage.setItem(seen,today)}catch{}}
 box.querySelector('button').onclick=reveal;
 const hd=lesson.querySelector(':scope > .song-hd');if(hd)hd.after(box);else lesson.prepend(box);
})();
