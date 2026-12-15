// Questions are spoken one at a time. The replies stay hidden until requested.
const scenes=[
['납품 일정','A client is waiting for an order.','How’s the delivery going?|What caused the delay?|When can we expect the boxes?|What can we do if they arrive late?|What would you like to check with me?', 'Things are getting a little complicated.|The truck arrived late.|We expect them by three.|We can send the urgent items first.|Can you confirm the delivery address?'],
['고양센터 미팅','You are planning the new shift.','How are things at the center?|What changed this week?|How did your team handle it?|Could you walk me through the new plan?|What do you need from me?','Things are changing for the better.|We changed the morning schedule.|We split the work into two shifts.|First, we check the labels together.|Could you check the numbers again?'],
['거래처 제안','You have an idea for a client.','What would you like to discuss?|How would that help us?|Could you give me an example?|What’s the next step?|Is there anything you’d like to ask me?','Can I run an idea by you?|It could save us an hour a day.|We could pack the small orders first.|Let’s try it for a week.|How does that sound to you?'],
['여행과 출장','Your flight has been delayed.','Where are you headed?|What happened to your flight?|What are you going to do now?|How will you get to your hotel?|What can I help you with?','I’m on my way to London.|It was delayed by two hours.|There’s nothing left to do but wait.|I’ll take the train.|Could you show me where the station is?'],
['가족과 일상','You meet a friend after the weekend.','How was your weekend?|Who did you spend it with?|What did you enjoy most?|Why was it special?|What would you like to ask me?','It was just what I needed.|I spent it with my family.|We took a walk by the river.|It had been a while since we all got together.|How was your weekend?'],
['취미와 음악','You are chatting with a new friend.','What do you like to do in your free time?|How did you get into it?|What song have you been listening to lately?|How does it make you feel?|What would you ask a music fan?','I like learning English through songs.|I started with a morning radio show.|I’ve been listening to Virtual Insanity.|The rhythm always gets me moving.|What kind of music are you into?']
].map(([name,setting,q,a])=>({name,setting,q:q.split('|'),a:a.split('|')}));
const bridges={
'생각할 때':["Let me think.|생각 좀 해볼게요.","Let me gather my thoughts.|생각을 정리해 볼게요.","How should I put this?|이걸 어떻게 말하면 좋을까요?","Give me a second.|잠깐만요.","That’s a good question.|좋은 질문이네요.","Let me see.|어디 보자.","I’m trying to remember.|기억을 떠올리는 중이에요.","Where do I start?|어디서부터 이야기할까요?","I’m not quite sure yet.|아직 확신이 없어요.","Off the top of my head…|지금 바로 떠오르는 건…"],
'못 들었을 때':["I didn’t catch that.|잘 못 들었어요.","Could you say that again?|다시 말씀해 주시겠어요?","Could you slow down a bit?|조금만 천천히 말씀해 주실래요?","What was the last part?|마지막에 뭐라고 하셨죠?","How do you spell that?|철자가 어떻게 되죠?","Did you say fifteen or fifty?|15라고 하셨나요, 50이라고 하셨나요?","Could you speak up a little?|조금 더 크게 말씀해 주실래요?","I missed the first part.|앞부분을 놓쳤어요.","Sorry, you cut out for a second.|잠깐 소리가 끊겼어요.","Could you repeat the number?|숫자를 다시 말씀해 주시겠어요?"],
'뜻을 확인할 때':["What do you mean by that?|어떤 뜻인가요?","Could you give me an example?|예를 들어 주실래요?","Let me make sure I understand.|제가 이해한 게 맞는지 확인할게요.","Is that what you mean?|그런 뜻인가요?","Are you saying we should wait?|기다리자는 말씀이신가요?","Could you walk me through it?|차근차근 설명해 주실래요?","How does that work?|어떻게 하는 건가요?","Did I get that right?|제가 제대로 이해했나요?","Which one do you mean?|어느 것을 말씀하시나요?","Can you put that another way?|다르게 표현해 주실래요?"],
'고쳐 말할 때':["What I mean is…|제 말은요…","Let me put it another way.|다르게 표현해 볼게요.","Let me start over.|처음부터 다시 말할게요.","That came out wrong.|말이 잘못 나왔어요.","I meant to say…|제가 하려던 말은…","To be more specific…|좀 더 구체적으로 말하면…","Here’s an example.|예를 들어 볼게요.","In other words…|다시 말해…","Let me break it down.|하나씩 설명할게요.","Sorry, I meant Friday.|아, 금요일이라는 뜻이었어요."],
'대화를 이어갈 때':["What about you?|당신은요?","How did that go?|어떻게 됐어요?","What happened next?|그다음에는요?","How did you feel about it?|기분이 어땠어요?","What makes you say that?|왜 그렇게 생각하세요?","Tell me more about it.|좀 더 이야기해 주세요.","Have you ever tried it?|해 보신 적 있으세요?","How did you get into it?|어떻게 시작하게 됐어요?","What would you do?|당신이라면 어떻게 하시겠어요?","What do you think so far?|지금까지는 어떠세요?"]};
const drills={
'2026-12-15':[
['Things are changing for the ___.','Things are changing for the better.|Traffic is getting worse.|Our delivery times are getting better.|The weather took a turn for the worse.|Things have changed for the better at work.','How are things at work?|What changed for the better?','THINGS are CHANGing for the WORSE.'],
['That’s not ___ way.','That’s not my way.|That’s not our way.|That’s not the usual way.|That’s not the safest way.|That’s not the way we do it.','What would happen naturally?|How do you usually do it?','That’s NOT NA­ture’s WAY.'],
['There’s nothing left to do but ___.','There’s nothing left to do but wait.|There’s nothing left to do but try again.|There’s nothing left to do but apologize.|There’s nothing left to do but start over.|There’s nothing left to do but accept it.','What can we do now?|Is there anything else we can try?','There’s NOthing LEFT to DO but PRAY.']],
'2026-12-14':[
['You look ___.','You look great.|You look relieved.|You look so confident.|You look ready for the meeting.|You look much better today.','How do I look?|Do I look ready?','You LOOK so diVINE.'],
['Don’t you feel ___?','Don’t you feel better?|Don’t you feel tired?|Don’t you feel relieved?|Don’t you feel more confident?|Don’t you feel the same way?','How do you feel?|Does that feel right to you?','DON’T you FEEL RIGHT?'],
['I need to get ___ together.','I need to get it together.|I need to get my thoughts together.|I need to get my notes together.|I need to get the team together.|I need to get everything together.','What do you need to do first?|Would a short break help?','GET it toGEther.']]
};
const contexts=['일정이 달라진 이유를 거래처에 말하기','가족에게 오늘 있었던 일 말하기','친구의 이야기에 공감하고 되묻기','여행 중 예상 밖의 일 설명하기','내일 할 일을 동료에게 제안하기'];
const interviews={'2026-12-15':['Jay Kay · BBC Breakfast','https://www.youtube.com/watch?v=V84hUjWHTQQ']};
const drillPrompts={
'2026-12-15':[
 ['상황이 점점 나아지고 있어요.','교통 상황이 더 나빠지고 있어요.','배송 시간이 개선되고 있어요.','날씨가 갑자기 나빠졌어요.','직장 상황이 더 좋아졌어요.'],
 ['그건 제 방식이 아니에요.','그건 우리 방식이 아니에요.','그건 평소에 하던 방식이 아니에요.','그 방법이 가장 안전한 건 아니에요.','우리는 그렇게 하지 않아요.'],
 ['이제 기다릴 수밖에 없어요.','다시 해 보는 수밖에 없어요.','사과하는 수밖에 없어요.','처음부터 다시 해야겠어요.','받아들이는 수밖에 없어요.']],
'2026-12-14':[
 ['정말 멋져 보여요.','안도한 것 같아요.','정말 자신감 있어 보여요.','회의 준비가 된 것 같네요.','오늘은 훨씬 좋아 보여요.'],
 ['한결 낫지 않아요?','피곤하지 않아요?','안심되지 않나요?','좀 더 자신감이 생기지 않아요?','당신도 같은 기분 아닌가요?'],
 ['마음을 다잡아야겠어요.','생각을 정리해야겠어요.','메모를 정리해야겠어요.','팀을 모아야겠어요.','다 챙겨야겠어요.']]
};
