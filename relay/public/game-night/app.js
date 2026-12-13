(() => {
  'use strict';
  const data=window.GAME_NIGHT,$=id=>document.getElementById(id);
  const demoPair=['Snoring','打呼噜','Grinding your teeth','磨牙'];
  const pair=(zh,en)=>`${zh}<span class="sub-en" lang="en">${en}</span>`;
  const labels={red:['语言削弱','Language limit']};
  const demoMode=new URLSearchParams(location.search).get('demo')==='1';
  const demoPhone=demoMode&&new URLSearchParams(location.search).get('phone')==='1';
  const demoSeat=Math.max(1,Math.min(6,Number(new URLSearchParams(location.search).get('seat'))||1));
  const key=demoMode?'lighthouse-game-night-demo':'lighthouse-game-night-tv-v3';
  const apiBase=['localhost','127.0.0.1'].includes(location.hostname)?'':(window.ROOM_API_BASE||'');
  const joinId=new URLSearchParams(location.hash.slice(1)).get('join');
  const playerKey=id=>`lighthouse-game-night-player:${id}`;
  let session=null,state=null,game='spy',capacity=10,view='play',page=0,busy=false,offset=0,signature='',phoneSignature='',revealed=false,wordTimeout=null,confirmAction=null;
  let chosenMode=null,joinGeneration=1;
  const phoneHintsOpen={spy:false,werewolf:false};
  function applyGameTheme(){
    document.documentElement.dataset.game=game;
    document.body.dataset.game=game;
    document.querySelector('meta[name="theme-color"]').content=game==='spy'?'#252b39':'#17342b';
  }
  try {if(!demoMode)session=JSON.parse(sessionStorage.getItem(key)||'null');} catch {}
  try {if(!demoMode&&joinId){const saved=JSON.parse(localStorage.getItem(playerKey(joinId))||'null');if(saved?.id===joinId&&saved.role==='player')session=saved;}}catch {}
  if (joinId && (session?.id!==joinId || session.role!=='player')) session=null;
  const isPhone=demoPhone||!!joinId||session?.role==='player';
  if (isPhone) {$('host-app').hidden=true;$('phone-app').hidden=false;}
  function saveSession(value) {
    const previous=session;session=value;
    try {value?sessionStorage.setItem(key,JSON.stringify(value)):sessionStorage.removeItem(key);}catch {}
    try {if(value?.role==='player')localStorage.setItem(playerKey(value.id),JSON.stringify(value));else if(previous?.role==='player'&&JSON.parse(localStorage.getItem(playerKey(previous.id))||'null')?.token===previous.token)localStorage.removeItem(playerKey(previous.id));}catch {}
  }
  function deviceId() {
    const name='lighthouse-game-night-device';let value=localStorage.getItem(name);
    if(!value){value=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');localStorage.setItem(name,value);}
    return value;
  }
  async function request(path,body,auth=true) {
    const headers={};if (body!==undefined) headers['Content-Type']='application/json';
    if (auth&&session) headers.Authorization=`Bearer ${session.token}`;
    const response=await fetch(`${apiBase}/api/game-night${path}`,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
    const value=await response.json();
    if (!response.ok) {const error=new Error(value.error||value.message||'操作失败，请重试');error.status=response.status;throw error;}
    return value;
  }
  function errorText(error) {return error.name==='TimeoutError'||error.name==='TypeError'?'连接暂时中断，请重试 · Connection lost. Please retry.':`${error.message} · Please check and retry.`;}
  function status(message='') {const el=isPhone?document.querySelector('.phone-error'):$('status');if(el)el.textContent=message;}
  async function sync() {
    if (!session||busy) return;
    if(demoMode){updateDemoPrivate();demoPhone?renderPhone():renderHost();updateTimer();return;}
    const current=session;
    try {
      const next=await request(`/${current.id}`);
      if(session!==current||next.generation<(state?.generation||0))return;
      state=next;game=next.game;capacity=next.capacity;offset=next.serverTime-Date.now();
      if (isPhone) renderPhone();else renderHost();
      updateTimer();
    } catch(error) {
      hideWord();
      if ([401,410].includes(error.status)) {
        if(session!==current)return;
        saveSession(null);state=null;signature='';phoneSignature='';
        if(isPhone&&error.status===401)await renderJoin(true);
        else if (isPhone) $('phone-app').innerHTML=`<div class="phone-brand">lighthouse<span>灯塔 · 英语桌游夜</span></div><h1>${pair('本场桌游已解散或失效','This game session has ended')}</h1><p>${pair('请向主持人获取新场次的二维码。','Ask the host for a new session QR code.')}</p>`;
        else {renderHost();status(errorText(error));}
      } else status(errorText(error));
    }
  }
  async function action(name,body={}) {
    if (!session||busy) return;
    if(demoMode){demoAction(name,body);updateDemoPrivate();demoPhone?renderPhone():renderHost();updateTimer();return;}
    busy=true;status();
    try {
      const result=await request(`/${session.id}/${name}`,body);
      if(name==='end'){
        saveSession(null);state=null;signature='';phoneSignature='';view='play';busy=false;renderHost();updateTimer();return;
      }
      if(name==='reset'){
        state={...state,generation:result.generation,players:[],stage:'lobby',dealt:false,card:null,result:null};view='play';signature='';
      }
      busy=false;await sync();
      if (result.team) status(result.team==='spy'?'该玩家是卧底 · This player was a spy.':'该玩家是平民 · This player was a civilian.');
    } catch(error) {busy=false;status(errorText(error));}
  }
  function resetDemo(nextGame='spy') {
    session={role:'host',id:'demo'};
    state={game:nextGame,capacity:6,round:1,stage:'speak',active:demoPhone?demoSeat:1,dealt:true,players:Array.from({length:6},(_,i)=>({seat:i+1,mode:i%2?'expert':'beginner',alive:true,seen:!demoPhone,drawn:false})),card:null,result:null,timer:{remaining:nextGame==='spy'?20000:45000,total:nextGame==='spy'?20000:45000,deadline:null}};
    state.demoCards={};game=nextGame;capacity=6;signature='';
  }
  const demoWolfRoles=[0,0,1,2,3,5];
  function updateDemoPrivate(){
    if(!demoPhone)return;
    const p=state.players.find(p=>p.seat===demoSeat);
    state.me={seat:p.seat,mode:p.mode,card:state.demoCards[p.seat]||null};delete state.word;delete state.role;delete state.hints;
    if(state.stage!=='result'){
      if(game==='spy'){const index=demoSeat===6?2:0;state.word={en:demoPair[index],zh:demoPair[index+1]};state.hints=[...data.demoSpyHints.slice(0,2),...data.demoSpyHints.slice(3,5),...data.phoneHints.spy.slice(2)];}
      else {const r=data.roles[demoWolfRoles[demoSeat-1]];state.role={zh:r[0],en:r[1],descriptionZh:r[2],descriptionEn:r[3]};}
    }
  }
  function demoAction(name,body) {
    const player=state.players.find(p=>p.seat===state.active),t=state.timer;
    if(name==='select')state.active=body.seat;
    if(name==='seen')state.players.find(p=>p.seat===demoSeat).seen=true;
    if(name==='draw'&&player.mode==='expert'&&!state.demoCards[state.active]){
      const pool=data.challenges.red;state.demoCards[state.active]={kind:'red',values:pool[Math.floor(Math.random()*pool.length)]};player.drawn=true;
    }
    if(name==='next'){const next=state.players.find(p=>p.alive&&p.seat>state.active);if(next)state.active=next.seat;else state.stage='discuss';t.deadline=null;t.total=t.remaining=state.stage==='discuss'?(game==='spy'?60000:120000):(game==='spy'?20000:45000);}
    if(name==='round'){state.round++;state.demoCards={};state.players.forEach(p=>p.drawn=false);state.active=state.players.find(p=>p.alive).seat;state.stage='speak';t.deadline=null;t.total=t.remaining=game==='spy'?20000:45000;}
    if(name==='stage'){state.stage=body.stage;t.deadline=null;t.total=t.remaining=game==='spy'?20000:45000;}
    if(name==='eliminate'){player.alive=false;const alive=state.players.filter(p=>p.alive);if(game==='spy'&&(!alive.some(p=>p.seat===6)||alive.length<=3)){state.stage='result';state.result={winner:player.seat===6?'civilian':'spy',pair:[...demoPair],spies:[6]};}state.active=alive[0]?.seat||1;}
    if(name==='reveal'){state.stage='result';state.result=game==='spy'?{winner:'draw',pair:[...demoPair],spies:[6]}:{winner:'manual',roles:state.players.map(p=>({seat:p.seat,zh:data.roles[demoWolfRoles[p.seat-1]][0],en:data.roles[demoWolfRoles[p.seat-1]][1]}))};t.deadline=null;}
    if(name==='newgame')resetDemo(body.game);
    if(name==='timer'){
      if(body.command==='toggle'){if(t.deadline&&t.deadline>Date.now()){t.remaining=t.deadline-Date.now();t.deadline=null;}else t.deadline=Date.now()+(t.remaining||t.total);}
      if(body.command==='reset'){t.deadline=null;t.remaining=t.total;}
      if(body.command==='preset'){t.deadline=null;t.total=t.remaining=body.seconds*1000;}
      if(body.command==='double'){t.total*=2;t.remaining=t.total;}
    }
    state.card=state.demoCards[state.active]||null;
  }
  function ask(zh,en,description,callback) {
    $('confirm-title').innerHTML=pair(zh,en);$('confirm-description').textContent=description;confirmAction=callback;$('confirm-dialog').showModal();
  }
  $('confirm-cancel').onclick=()=>$('confirm-dialog').close();
  $('confirm-ok').onclick=()=>{const callback=confirmAction;$('confirm-dialog').close();callback?.();};

  function renderHost() {
    applyGameTheme();
    document.querySelectorAll('[data-view]').forEach(b=>{const selected=b.dataset.view===view;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);});
    document.querySelectorAll('button[data-game]').forEach(b=>{const selected=b.dataset.game===game;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',selected);});
    $('capacity').textContent=capacity;$('capacity-control').hidden=true;$('joined-count').hidden=!session;
    $('joined-count').textContent=state?`${state.players.length} 人`:'';
    const roster=state?.players||[];
    const seatCount=Math.max(1,roster.length);
    $('players').innerHTML=Array.from({length:seatCount},(_,i)=>{
      const p=roster.find(p=>p.seat===i+1),current=!!p&&p.seat===state?.active;
      return `<button class="seat ${p?p.mode:'empty'} ${current?'current':''} ${p&&!p.alive?'out':''}" data-seat="${i+1}" ${!p||!p.alive?'disabled':''} aria-label="${i+1}号玩家 Player ${i+1}" aria-pressed="${current}"><strong>${i+1}</strong><span>${p?p.spectator?'观战 · Watching':!p.alive?'已出局 · Out':p.mode==='expert'?'大神':'小白':'待加入 · Open'}</span>${p?.drawn?'<small class="check" title="已抽卡 Card drawn">已抽</small>':''}</button>`;
    }).join('');
    $('players-note').innerHTML=state&&state.stage!=='lobby'?pair('点选号码，切换当前玩家','Select a number to change player'):pair('扫码按加入顺序领取号码','Scan to receive a player number');
    $('round-label').innerHTML=state?pair(`第 ${state.round} 轮`,`Round ${state.round}`):pair('准备开局','Getting ready');
    $('stage-title').textContent=data.games[game].zh;$('stage-subtitle').textContent=data.games[game].en;
    const canSpeak=state?.stage==='speak',canPlay=['speak','discuss'].includes(state?.stage);
    $('next-player').disabled=!canSpeak;$('next-round').disabled=!canPlay;$('eliminate').disabled=!canPlay;
    $('reveal').disabled=!state?.dealt||state?.stage==='result';
    $('manage-session').disabled=!session||demoMode;
    if(demoMode)document.querySelector('[data-view=join]').innerHTML=game==='spy'?'身份与词总览<span lang="en">Roles and words</span>':'角色身份总览<span lang="en">Werewolf roles</span>';
    for(const id of ['timer-toggle','timer-reset']) $(id).disabled=!session;
    const t=state?.timer,standard=game==='spy'?20000:45000;
    $('timer-double').disabled=!t||t.deadline!==null||t.remaining!==standard||t.total!==standard;
    $('timer-presets').innerHTML=(game==='spy'?[20,60]:[30,45,120]).map(s=>`<button data-seconds="${s}" ${!session?'disabled':''} aria-label="${s}秒 ${s} seconds">${s}s · ${s}秒</button>`).join('');
    const nextSignature=JSON.stringify([view,page,game,capacity,state?.stage,state?.players,state?.active,state?.card,state?.result,state?.qr]);
    if(signature!==nextSignature) {signature=nextSignature;renderStage();}
  }
  function cardHTML(card) {
    const c=card.values,label=labels[card.kind];
    return `<article class="drawn-card ${card.kind}"><div class="card-kind">${label[0]} · ${label[1]}</div><h3>${c[0]}<span lang="en">${c[1]}</span></h3><p>${pair(c[2],c[3])}</p>${c[4]?`<div class="card-example" lang="en">${c[4]}<span lang="zh-CN">${c[5]}</span></div>`:''}</article>`;
  }
  function renderStage() {
    const el=$('stage-content');
    if(demoMode&&view==='join') {
      const spyGame=game==='spy';
      el.innerHTML=`<h3 class="overview-title">${pair(spyGame?'模拟主持：身份与词总览':'模拟主持：角色身份总览',spyGame?'Demo host: roles and words':'Demo host: Werewolf roles')}</h3><table class="demo-roster"><thead><tr><th>玩家 / Player</th><th>身份 / Role</th><th>${spyGame?'词语 / Word':'角色职责 / Role task'}</th></tr></thead><tbody>${state.players.map(p=>{
        const r=data.roles[demoWolfRoles[p.seat-1]],spy=p.seat===6;
        const tasks=['夜晚选目标 · Choose a target','夜晚查验 · Check a player','解药 / 毒药 · Antidote / poison','出局可开枪，毒杀除外 · Shoot unless poisoned','夜晚保护 · Protect a player','观察投票 · Observe and vote'];
        return `<tr class="${p.seat===state.active?'active-row':''}"><td>${p.seat}</td><td>${spyGame?(spy?'卧底 · Spy':'平民 · Civilian'):`${r[0]} · ${r[1]}`}</td><td>${spyGame?`${demoPair[spy?3:1]} · ${demoPair[spy?2:0]}`:tasks[demoWolfRoles[p.seat-1]]}</td></tr>`;
      }).join('')}</tbody></table><p class="overview-note">${pair(spyGame?'仅模拟主持看得到阵营；正式玩家手机只显示自己的词。':'模拟主持看全部角色；正式手机只显示本人的角色与技能。',spyGame?'Only this demo host sees teams. Real phones show their own word only.':'Demo host sees all roles. Real phones show only their own role and skill.')}</p><button id="preview-phone" class="quiet">预览 ${state.active} 号的手机<span lang="en">Preview player ${state.active}’s phone</span></button>`;
      $('preview-phone').onclick=()=>window.open(`${location.pathname}?demo=1&phone=1&game=${game}&seat=${state.active}`,'_blank','noopener');return;
    }
    if(demoMode&&view==='cards'){
      const cards=data.challenges.red.map(values=>({kind:'red',values}));
      page=Math.max(0,Math.min(page,cards.length-1));el.innerHTML=cardHTML(cards[page])+`<div class="pager"><button id="demo-prev" class="quiet" ${!page?'disabled':''}>上一张<span lang="en">Previous</span></button><span>演示卡牌 · Demo cards ${page+1} / ${cards.length}</span><button id="demo-next" class="quiet" ${page===cards.length-1?'disabled':''}>下一张<span lang="en">Next</span></button></div>`;
      $('demo-prev').onclick=()=>{page--;signature='';renderHost();};$('demo-next').onclick=()=>{page++;signature='';renderHost();};return;
    }
    if(view==='join'&&state) {el.innerHTML=`<div class="setup-content"><div class="setup-copy"><h3>${pair('扫码跟上当前游戏','Scan to follow the game')}</h3><p>${pair('中途加入也能看流程，下一局自动参加。','Late arrivals can follow now and play next game.')}</p></div><div class="qr-wrap"><img src="${state.qr}" alt="玩家加入二维码 Player join QR code"></div></div>`;return;}
    if(view!=='play'&&view!=='join') {renderReading();return;}
    if(!session) {
      el.innerHTML=`<div class="setup-content"><div class="setup-copy"><h3>${pair('一人一部手机，大屏一起玩','Phones for secrets. TV for play.')}</h3><p>${pair('创建活动后，几人加入就几人开始。','Create a session and start with whoever has joined.')}</p>${game==='spy'?'<label class="word-level-label" for="word-level">选择词库 · Word bank</label><select id="word-level"><option value="daily">社交趣词 · Social & funny · 47组</option><option value="advanced">进阶词库 · Advanced · 3组</option></select>':''}<button id="create-session">创建活动，显示二维码<span lang="en">Create session and show QR</span></button><p class="small-note">${pair(game==='spy'?'内置50组双语词对，开局自动发词。':'开局随机分配角色，每人手机查看自己的身份。',game==='spy'?'50 bilingual word pairs. Words are dealt automatically.':'Roles are dealt randomly. Each phone shows its own role.')}</p></div></div>`;
      $('create-session').onclick=createSession;return;
    }
    if(!state) {el.innerHTML=`<h3>${pair('正在连接活动','Connecting to the session')}</h3>`;return;}
    if(state.stage==='lobby') {
      el.innerHTML=`<div class="setup-content"><div class="setup-copy"><h3>${pair('扫码，选模式，入座。','Scan. Pick a mode. Take a seat.')}</h3><p>${pair(`已加入 ${state.players.length} 人，随时开局`,`${state.players.length} players joined. Start anytime.`)}</p>${game==='werewolf'?`<p class="role-setup">${pair(state.roleCounts.length?`本局${state.players.filter(p=>!p.spectator).length}人：${state.roleCounts.map(r=>r.zh+'×'+r.count).join('、')}`:'手机加入后显示本局角色配置',state.roleCounts.length?state.roleCounts.map(r=>r.en+' × '+r.count).join(', '):'Role counts appear as players join')}</p>`:`<p class="role-setup">${pair(state.wordLevel==='advanced'?'本局使用进阶词库 · 3组':'本局使用社交趣词 · 47组',state.wordLevel==='advanced'?'Advanced word bank · 3 pairs':'Social & funny word bank · 47 pairs')}</p>`}<button id="start-game" ${!state.players.length?'disabled':''}>${game==='spy'?'按当前人数发词开局':'按当前人数开始游戏'}<span lang="en">${game==='spy'?'Deal secret words':'Start the game'}</span></button></div><div class="qr-wrap"><img src="${state.qr}" alt="玩家加入二维码 Player join QR code"><p>每人手机扫码<br><small lang="en">Scan on your own phone</small></p></div></div>`;
      $('start-game').onclick=()=>action('start');return;
    }
    if(state.stage==='result') {
      const result=state.result;
      if(game==='werewolf'){el.innerHTML=`<h3>${pair('本局结束，角色揭晓','Game over. Reveal the roles.')}</h3><table class="demo-roster"><tbody>${result.roles.map(r=>`<tr><td>${r.seat}号 / Player ${r.seat}</td><td>${r.zh} · ${r.en}</td></tr>`).join('')}</tbody></table><p class="overview-note">${pair('狼人杀的技能结算和胜负由主持人判断。','The host resolves skills and decides the winning team.')}</p><button id="new-game">再来一局<span lang="en">New game</span></button>`;$('new-game').onclick=()=>action('newgame',{game});return;}
      const winner=result.winner==='civilian'?['平民获胜！','Civilians win!']:result.winner==='spy'?['卧底获胜！','Spies win!']:['本局结束，一起揭晓','Round finished. Reveal the words.'];
      el.innerHTML=`<h3>${pair(...winner)}</h3><div class="result-words"><div>平民词 · Civilian<strong lang="en">${result.pair[0]}</strong>${result.pair[1]}</div><div>卧底词 · Spy<strong lang="en">${result.pair[2]}</strong>${result.pair[3]}</div></div><p class="big-copy">${pair(`卧底：${result.spies.join('、')}号`,`Spies: ${result.spies.join(', ')}`)}</p><div class="stage-actions"><button id="new-game">再来一局，换组词<span lang="en">New game, new words</span></button></div>`;
      $('new-game').onclick=()=>action('newgame',{game});return;
    }
    if(state.stage==='discuss') {
      el.innerHTML=`<h3>${pair(...(game==='spy'?['谁的描述，露出了破绽？','Whose story sounds different?']:['白天讨论，找出狼人。','Discuss and find the werewolves.']))}</h3><p class="big-copy">${pair('自由讨论，然后举手投票。','Discuss freely, then vote by a show of hands.')}</p><p>${pair('主持人点选左侧号码，再标记出局。','The host selects a player number, then marks the elimination.')}</p><div class="stage-actions"><button id="back-speak" class="quiet">继续本轮发言<span lang="en">Return to speaking</span></button><button id="round-from-stage">进入下一轮<span lang="en">Next round</span></button></div>`;
      $('back-speak').onclick=()=>action('stage',{stage:'speak'});$('round-from-stage').onclick=()=>action('round');return;
    }
    const player=state.players.find(p=>p.seat===state.active);
    if(!player)return;
    const mode=`<p class="card-context">${pair(player.mode==='expert'?'英语大神 · 入场已确定':'英语小白 · 入场已确定',player.mode==='expert'?'Expert · Fixed at entry':'Beginner · Fixed at entry')}</p>`;
    if(state.card) {
      el.innerHTML=`<div class="card-wrap"><p class="card-context">${state.active}号玩家<span lang="en">Player ${state.active} · Round ${state.round}</span></p>${cardHTML(state.card)}</div>`;
    } else {
      el.innerHTML=`<div class="empty-draw"><h3>${pair(`轮到 ${state.active} 号玩家`,`Player ${state.active}, your turn`)}</h3>${mode}<p class="big-copy">${pair(player.mode==='expert'?'抽一张削弱卡，挑战英语表达':'自由描述，放心开口',player.mode==='expert'?'Draw a language limit card':'Speak freely, in your own words')}<span class="sub-en">${player.mode==='expert'?'大神每轮抽一次 · One card per expert, per round':'小白无需抽卡 · No card needed for beginners'}</span></p>${player.mode==='expert'?'<button id="draw-card">抽取本轮削弱卡<span lang="en">Draw this round’s limit card</span></button>':''}</div>`;
      if($('draw-card'))$('draw-card').onclick=()=>action('draw');
    }
  }
  function renderReading() {
    const g=data.games[game];let pages=[];
    if(view==='rules') {
      pages=g.steps.map((s,i)=>({title:`${i+1} · ${s[0]}`,subtitle:s[1],zh:s[2],en:s[3]}));
      pages.push(...g.wins.map(w=>({title:'胜负判定',subtitle:'How to win',zh:w[0],en:w[1]})));
      if(game==='werewolf') {
        const setup=data.setup.find(row=>row[0]===(state?.players.filter(p=>!p.spectator).length||capacity));
        pages.push(setup?{title:'本场角色配置',subtitle:'Roles for this group',zh:setup.slice(1).map((n,i)=>`${data.roles[i][0]} ${n}`).join(' · '),en:setup.slice(1).map((n,i)=>`${data.roles[i][1]} ${n}`).join(' · ')}:{title:'少人数自由体验',subtitle:'Small-group practice',zh:'少于6人时采用体验角色配置，不限制开局；主持人仍负责带领夜间行动。',en:'Small groups use a practice role setup with no minimum-player gate. The host still leads night actions.'});
        pages.push(...data.roles.map(r=>({title:r[0],subtitle:r[1],zh:r[2],en:r[3]})));
      }
      pages.push(...g.extra.map(r=>({title:'补充规则',subtitle:'Additional rule',zh:r[0],en:r[1]})));
    } else {
      const phrases=view==='phrases'?[...g.phrases,...data.supportPhrases]:g.cues;
      pages=phrases.map(p=>({title:view==='phrases'?'试着这样开口':'主持口令',subtitle:view==='phrases'?'Try saying this':'Host cue',zh:p[1],en:p[0],phrase:true}));
    }
    page=Math.min(page,pages.length-1);const p=pages[page];
    $('stage-content').innerHTML=`<div class="reading-page"><h3>${pair(p.title,p.subtitle)}</h3>${p.phrase?`<p class="phrase-main" lang="en">${p.en}</p><p class="phrase-zh">${p.zh}</p>`:`<div class="reading-body">${pair(p.zh,p.en)}</div>`}</div><div class="pager"><button id="page-prev" class="quiet" ${page===0?'disabled':''}>上一条<span lang="en">Previous</span></button><span>${page+1} / ${pages.length}</span><button id="page-next" class="quiet" ${page===pages.length-1?'disabled':''}>下一条<span lang="en">Next</span></button></div>`;
    $('page-prev').onclick=()=>{page--;signature='';renderHost();};$('page-next').onclick=()=>{page++;signature='';renderHost();};
  }
  async function createSession() {
    if(busy)return;busy=true;$('create-session').disabled=true;
    try {const value=await request('',{game,capacity,wordLevel:$('word-level')?.value||'daily',baseUrl:location.origin+location.pathname},false);saveSession(value);busy=false;await sync();}
    catch(error){busy=false;$('create-session').disabled=false;status(errorText(error));}
  }
  function updateTimer() {
    const t=state?.timer;
    const ms=t?t.deadline===null?t.remaining:Math.max(0,t.deadline-Date.now()-offset):(game==='spy'?20000:45000);
    const sec=Math.ceil(ms/1000);$('timer-display').textContent=`${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
    const running=t?.deadline!==null&&ms>0&&!!t;
    const timerStatus=ms===0?'时间到 · Time is up':running?'计时中 · Running':'准备 / 暂停 · Ready / Paused';
    if($('timer-state').textContent!==timerStatus)$('timer-state').textContent=timerStatus;
    $('timer-toggle').innerHTML=running?'暂停计时<span lang="en">Pause timer</span>':'开始 / 继续<span lang="en">Start / resume</span>';
    $('timer-display').closest('.timer').classList.toggle('finished',ms===0);
  }
  $('players').onclick=e=>{const b=e.target.closest('[data-seat]');if(b&&!b.disabled)action('select',{seat:Number(b.dataset.seat)});};
  $('minus').onclick=()=>{capacity=Math.max(1,capacity-1);signature='';renderHost();};$('plus').onclick=()=>{capacity=Math.min(10,capacity+1);signature='';renderHost();};
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;page=0;document.querySelectorAll('[data-view]').forEach(n=>{n.classList.toggle('selected',n===b);n.setAttribute('aria-pressed',n===b);});renderHost();});
  document.querySelectorAll('button[data-game]').forEach(b=>b.onclick=()=>{
    if(game===b.dataset.game)return;
    if(session)ask('切换游戏，重新开局？','Switch games and start over?','当前游戏分配、轮次和卡牌将清空，已加入玩家保留。Game assignments, rounds and cards reset; players stay.',()=>{view='play';page=0;action('newgame',{game:b.dataset.game});});
    else {game=b.dataset.game;page=0;signature='';renderHost();updateTimer();}
  });
  $('timer-toggle').onclick=()=>action('timer',{command:'toggle'});$('timer-reset').onclick=()=>action('timer',{command:'reset'});$('timer-double').onclick=()=>action('timer',{command:'double'});
  $('timer-presets').onclick=e=>{const b=e.target.closest('[data-seconds]');if(b)action('timer',{command:'preset',seconds:Number(b.dataset.seconds)});};
  $('next-player').onclick=()=>{view='play';action('next');};
  $('next-round').onclick=()=>ask('进入下一轮？','Start the next round?',game==='spy'?'场内大神恢复一次削弱卡机会，词语不变。Experts draw again; secret words stay the same.':'场内大神恢复一次削弱卡机会，角色不变。Experts draw again; roles stay the same.',()=>{view='play';action('round');});
  $('eliminate').onclick=()=>ask(`确认 ${state.active} 号出局？`,`Eliminate player ${state.active}?`,'按现场投票结果操作；这会影响胜负判定。Use the actual vote result; this affects the winner.',()=>{view='play';action('eliminate',{seat:state.active});});
  $('reveal').onclick=()=>ask(game==='spy'?'结束本局并公开词语？':'结束本局并公开角色？',game==='spy'?'Finish and reveal the words?':'Finish and reveal the roles?',game==='spy'?'词语和卧底号码将公开，未分胜负记平局。Words and spies will be public; an undecided game is a draw.':'全部角色将公开，技能结算与胜负仍由主持人判断。All roles will be public; the host resolves skills and the winner.',()=>{view='play';action('reveal');});
  $('manage-session').onclick=()=>$('session-dialog').showModal();
  $('close-session-dialog').onclick=()=>$('session-dialog').close();
  $('reset-players').onclick=()=>{
    $('session-dialog').close();
    ask('清空人数，重新入场？','Clear players and start entry again?','当前词语、身份、卡牌和人数将清空。二维码保留，手机原页面可重新选择模式入场。Assignments, cards and players reset. The QR code stays; phones can rejoin on the same page.',()=>action('reset'));
  };
  $('end-session').onclick=()=>{
    $('session-dialog').close();
    ask('解散当前桌游？','Disband this game session?','关闭本场活动，所有玩家退出，原二维码失效。之后可直接创建新场次。Close the session for everyone and invalidate its QR code. You can create a new session afterward.',()=>action('end'));
  };
  $('fullscreen').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen();}catch{status('请使用浏览器全屏功能 · Please use browser full screen.');}};

  async function renderJoin(reset=false) {
    chosenMode=null;
    try{const info=await request(`/${joinId}/info`,undefined,false);game=info.game;joinGeneration=info.generation;}catch(error){$('phone-app').innerHTML='<p class="phone-error" role="status"></p>';status(errorText(error));return;}
    applyGameTheme();
    $('phone-app').innerHTML=`<div class="phone-brand">lighthouse<span>灯塔 · 英语桌游夜</span></div><h1>${pair('先选你的英语模式','Choose your mode')}</h1>${reset?`<p class="phone-status">${pair('主持人已重置人数，在这里重新入场即可，不用再扫码。','The host reset the players. Rejoin here; no need to scan again.')}</p>`:''}<p class="phone-hint">${pair('同一手机浏览器重复扫码会回到原座位。模式入场后固定；大神每轮抽削弱卡，小白自由发言。','Rescanning in this phone browser returns you to your seat. Your mode is fixed: experts draw limit cards; beginners speak freely.')}</p><div class="mode-choice"><button class="expert" data-join-mode="expert" aria-pressed="false">英语大神<span lang="en">Expert · Limit cards</span></button><button class="beginner" data-join-mode="beginner" aria-pressed="false">英语小白<span lang="en">Beginner · Speak freely</span></button></div><button id="join-session" disabled>领取玩家号码<span lang="en">Get my player number</span></button><p class="phone-error" role="status"></p>`;
    document.querySelectorAll('[data-join-mode]').forEach(b=>b.onclick=()=>{chosenMode=b.dataset.joinMode;document.querySelectorAll('[data-join-mode]').forEach(n=>n.setAttribute('aria-pressed',n===b));$('join-session').disabled=false;});
    $('join-session').onclick=async()=>{
      if(busy)return;busy=true;$('join-session').disabled=true;
      try{const value=await request(`/${joinId}/join`,{mode:chosenMode,deviceId:deviceId(),generation:joinGeneration},false);saveSession(value);busy=false;await sync();}
      catch(error){busy=false;if(error.status===409){await renderJoin(error.message.includes('重置'));status(errorText(error));}else{$('join-session').disabled=false;status(errorText(error));}}
    };
  }
  function hideWord() {
    clearTimeout(wordTimeout);revealed=false;
    const word=$('private-word');if(word){word.hidden=true;word.textContent='';}
    const cover=$('word-cover');if(cover)cover.hidden=false;
    const button=$('show-word');if(button)button.innerHTML=game==='spy'?'查看我的词语<span lang="en">Show my word</span>':'查看我的身份<span lang="en">Show my role</span>';
  }
  function renderPhone() {
    if(!state)return;
    applyGameTheme();
    const next=JSON.stringify([state.game,state.stage,state.round,state.active,state.me,state.players,state.result,state.word,state.role,state.card,state.hints]);
    if(phoneSignature===next)return;phoneSignature=next;
    hideWord();
    const me=state.players.find(p=>p.seat===state.me.seat),active=state.active===me.seat;
    let body='';
    if(state.stage==='lobby')body=`<h1>${pair('已入场，随时开玩','You are in. Start anytime.')}</h1><p class="phone-hint">${pair('不用凑满人数，主持人可随时开始。游戏分配、抽卡、讨论和揭晓都会同步显示。','No need to fill the table. The host can start anytime. Game assignments, cards, discussion and results appear here.')}</p><p class="phone-status">${pair(`已有 ${state.players.length} 人加入`,`${state.players.length} players have joined`)}</p>`;
    else if(state.stage==='result') {
      const r=state.result;
      body=game==='spy'?`<h1>${pair('本局已结束','This game has ended')}</h1><p class="phone-hint">${pair(r.winner==='civilian'?'平民获胜':r.winner==='spy'?'卧底获胜':'本局平局',r.winner==='civilian'?'Civilians win':r.winner==='spy'?'Spies win':'This game is a draw')}</p><div class="result-words"><div>平民 · Civilian<strong lang="en">${r.pair[0]}</strong>${r.pair[1]}</div><div>卧底 · Spy<strong lang="en">${r.pair[2]}</strong>${r.pair[3]}</div></div><p>${pair(`卧底：${r.spies.join('、')||'无'}号`,`Spies: ${r.spies.join(', ')||'none'}`)}</p>`:`<h1>${pair('狼人杀角色揭晓','Werewolf roles revealed')}</h1>${r.roles.map(role=>`<p class="phone-status">${role.seat}号 · ${role.zh}<span class="sub-en" lang="en">Player ${role.seat} · ${role.en}</span></p>`).join('')}<p>${pair('本局胜负由主持人宣布。','The host announces the winning team.')}</p>`;
    }
    else {
      if(state.word||state.role)body+=`<div id="word-cover" class="phone-word-cover">${pair(game==='spy'?'秘密词已遮住':'身份已遮住',game==='spy'?'Your word is hidden':'Your role is hidden')}</div><div id="private-word" class="phone-word" hidden></div><button id="show-word">${game==='spy'?'查看我的词语':'查看我的身份'}<span lang="en">${game==='spy'?'Show my word':'Show my role'}</span></button>${!me.seen?`<button id="seen-word" class="quiet" disabled>我记住了，隐藏<span lang="en">Got it. Hide it.</span></button>`:''}`;
      {
        body+=`<p class="phone-status">${pair(state.stage==='discuss'?'现在：讨论与举手投票':`现在：${state.active}号玩家发言`,state.stage==='discuss'?'Now: discuss and vote by a show of hands':`Now: player ${state.active} is speaking`)}</p>`;
        if(me.spectator)body+=`<p class="phone-hint">${pair('本局进行中，你可跟看流程，下一局自动加入。','Follow this game now. You will play in the next game.')}</p>`;
        else if(!me.alive)body+=`<p class="phone-hint">${pair('本局已出局，可以继续看流程，请勿提示。','You are out. Follow the game without giving hints.')}</p>`;
        if(state.stage==='speak') {
          if(active&&me.alive&&me.mode==='expert'&&!state.me.card)body+=`<button id="phone-draw">抽取本轮削弱卡<span lang="en">Draw my limit card for this round</span></button>`;
          if(state.card)body+=`<p>${pair(`当前 ${state.active} 号的功能卡`,`Player ${state.active}’s current card`)}</p>${cardHTML(state.card)}`;
        }
      }
    }
    const phoneHints=game==='spy'&&state.hints?state.hints:data.phoneHints[game];
    const hints=`<details id="phone-hints" class="phone-hints" ${phoneHintsOpen[game]?'open':''}><summary>表达小帮手 · ${phoneHints.length}条提示<span lang="en">Language help · ${phoneHints.length} tips</span></summary><p class="hint-note">${pair(game==='spy'&&state.hints?'相关词汇、描述参考和通用句式，按自己的想法组合使用。免费查看。':'随时免费查看。',game==='spy'&&state.hints?'Combine relevant vocabulary, descriptions and sentence starters in your own way. Free to read.':'Free to view anytime.')}</p><ul class="phone-hint-list">${phoneHints.map(h=>`<li><small>${h[0]}</small><p lang="en">${h[1]}</p><p>${h[2]}</p></li>`).join('')}</ul></details>`;
    $('phone-app').innerHTML=`<div class="phone-brand">lighthouse<span>${demoPhone?'手机模拟预览 · Demo phone':'灯塔 · 英语桌游夜'}</span></div><h2>${pair(data.games[game].zh,data.games[game].en)}</h2><div><p>你的号码 · Your number</p><div class="phone-seat">${me.seat}</div><p>${me.mode==='expert'?'英语大神 · Expert':'英语小白 · Beginner'} · 第 ${state.round} 轮 / Round ${state.round}</p></div>${hints}${body}<p class="phone-error" role="status"></p>`;
    const hintGame=game;$('phone-hints').addEventListener('toggle',event=>{phoneHintsOpen[hintGame]=event.currentTarget.open;});
    if($('show-word'))$('show-word').onclick=()=>{
      if(revealed){hideWord();return;}
      revealed=true;$('word-cover').hidden=true;$('private-word').hidden=false;
      const secret=state.word||state.role,en=document.createElement('strong'),zh=document.createElement('span');en.lang='en';en.textContent=secret.en;zh.textContent=secret.zh;$('private-word').replaceChildren(en,zh);
      if(state.role){const skill=document.createElement('p');skill.className='phone-role-skill';skill.textContent=state.role.descriptionZh+' '+state.role.descriptionEn;$('private-word').append(skill);}
      $('show-word').innerHTML=game==='spy'?'隐藏词语<span lang="en">Hide my word</span>':'隐藏身份<span lang="en">Hide my role</span>';
      if($('seen-word'))$('seen-word').disabled=false;
      wordTimeout=setTimeout(hideWord,8000);
    };
    if($('seen-word'))$('seen-word').onclick=()=>{hideWord();action('seen');};
    if($('phone-draw'))$('phone-draw').onclick=()=>action('draw');
  }
  window.addEventListener('hashchange',()=>{
    const nextJoin=new URLSearchParams(location.hash.slice(1)).get('join');
    if(!demoMode&&nextJoin&&nextJoin!==joinId)location.reload();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hideWord();else sync();});
  window.addEventListener('pagehide',hideWord);
  if(demoMode){
    resetDemo(new URLSearchParams(location.search).get('game')==='werewolf'?'werewolf':'spy');if(!demoPhone)view='join';document.querySelector('.brand>span').textContent='演示模式 · 6名模拟玩家 · Demo';
    const gallery=document.createElement('button');gallery.id='demo-gallery';gallery.className='quiet';gallery.innerHTML='5张削弱卡<span lang="en">All 5 limit cards</span>';gallery.onclick=()=>{view='cards';page=0;signature='';renderHost();};$('fullscreen').before(gallery);
    if(demoPhone){updateDemoPrivate();renderPhone();}else renderHost();
  }else if(isPhone){session?sync():renderJoin();}else{renderHost();if(session)sync();}
  if(!isPhone){const entry=document.createElement('button');entry.className='quiet';entry.id='demo-entry';entry.innerHTML=demoMode?'返回正式游戏<span lang="en">Exit demo</span>':'全部功能演示<span lang="en">Try all features</span>';entry.onclick=()=>{location.href=location.pathname+(demoMode?'':'?demo=1');};$('fullscreen').before(entry);}
  setInterval(()=>{if(!document.hidden)sync();},1500);
  setInterval(updateTimer,200);
})();
